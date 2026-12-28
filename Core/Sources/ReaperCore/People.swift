import Foundation

/// Somebody from your contacts.
public struct Person: Sendable {
    public struct Number: Sendable {
        let digits: String
        let isMobile: Bool

        public init(_ number: String, isMobile: Bool) {
            digits = PhoneNumber.plain(number)
            self.isMobile = isMobile
        }
    }

    public let name: String
    let others: [String]
    let numbers: [Number]

    /// `others`: first name, last name, nickname, company.
    public init(name: String, others: [String], numbers: [Number]) {
        self.name = name
        self.others = others
        self.numbers = numbers
    }
}

public enum People {
    /// How a nickname is kept, so "mein bester Freund" and "meinem besten Freund" are the same one.
    public static func nickname(_ called: String) -> String {
        called.lowercased().replacingOccurrences(of: "^(?:mein(?:e[nmr]?)? )?beste[nmr]? ", with: "beste ", options: .regularExpression)
    }

    /// "Max, Lisa und Papa" → three names.
    public static func names(in who: String) -> [String] {
        who.replacingOccurrences(of: " (?:und|and|&) ", with: ",", options: [.regularExpression, .caseInsensitive])
            .split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
    }

    public enum Found: Equatable {
        /// `isSure`: the name is written just like that, it doesn't only sound like it.
        case one(name: String, number: String, isSure: Bool = true)
        case several([String])
        case nobody
    }

    /// Who "Mama" or "Max" is. Between two people it asks instead of guessing.
    public static func find(_ spoken: String, among people: [Person], landline: Bool = false) -> Found {
        let reachable = people.filter { !$0.numbers.isEmpty }
        let (matching, isSure) = match(spoken, among: reachable)
        let found = matching.compactMap { person in
            (person.numbers.first { $0.isMobile != landline } ?? person.numbers.first).map { (name: person.name, number: $0.digits) }
        }
        guard let first = found.first else { return .nobody }
        if found.allSatisfy({ $0.name == first.name }) {
            // The same name with different numbers: the first one, but you look before it rings.
            return .one(name: first.name, number: first.number, isSure: isSure && found.allSatisfy { $0 == first })
        }
        return .several(found.map(\.name).reduce(into: []) { if !$0.contains($1) { $0.append($1) } })
    }

    /// Whole name, then a part of it, then all the words you said, then what only sounds like it ("Sofie" for "Sophie").
    public static func match(_ spoken: String, among people: [Person]) -> (people: [Person], isSure: Bool) {
        let want = plain(spoken)
        guard !want.isEmpty else { return ([], true) }
        let wanted = Set(want.split(separator: " "))
        let sure: [(Person) -> Bool] = [
            { plain($0.name) == want },
            { $0.others.map(plain).contains(want) },
            { wanted.isSubset(of: Set(plain(([$0.name] + $0.others).joined(separator: " ")).split(separator: " "))) },
        ]
        for rule in sure {
            let found = people.filter(rule)
            if !found.isEmpty { return (found, true) }
        }
        let sound = Sound.code(want)
        guard sound.count > 1 else { return ([], true) }
        return (people.filter { ([$0.name] + $0.others).contains { Sound.code(plain($0)) == sound } }, false)
    }

    static func plain(_ name: String) -> String {
        name.lowercased().split { !$0.isLetter && !$0.isNumber }.joined(separator: " ")
    }
}

/// How a German name sounds, as digits (Kölner Phonetik): "Meier", "Maier" and "Mayr" are the same.
enum Sound {
    static func code(_ name: String) -> String {
        let folded = name.lowercased().replacingOccurrences(of: "ß", with: "ss").folding(options: .diacriticInsensitive, locale: Locale(identifier: "de"))
        let letters = folded.filter { ("a"..."z").contains($0) }.map { $0 }
        var digits = ""
        for (at, letter) in letters.enumerated() {
            digits += digit(letter, before: at > 0 ? letters[at - 1] : nil, after: at + 1 < letters.count ? letters[at + 1] : nil)
        }
        let single = digits.reduce(into: "") { if $0.last != $1 { $0.append($1) } }
        return String(single.prefix(1)) + single.dropFirst().filter { $0 != "0" }
    }

    private static func digit(_ letter: Character, before: Character?, after: Character?) -> String {
        func next(_ any: String) -> Bool { after.map(any.contains) ?? false }
        func last(_ any: String) -> Bool { before.map(any.contains) ?? false }
        switch letter {
        case "a", "e", "i", "j", "o", "u", "y": return "0"
        case "h": return ""
        case "b": return "1"
        case "p": return next("h") ? "3" : "1"
        case "d", "t": return next("csz") ? "8" : "2"
        case "f", "v", "w": return "3"
        case "g", "k", "q": return "4"
        case "c":
            if last("sz") { return "8" }
            return next(before == nil ? "ahkloqrux" : "ahkoqux") ? "4" : "8"
        case "x": return last("ckq") ? "8" : "48"
        case "l": return "5"
        case "m", "n": return "6"
        case "r": return "7"
        default: return "8" // s, z
        }
    }
}
