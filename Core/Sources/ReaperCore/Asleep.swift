import Foundation

/// What Reaper understands on its own while iOS keeps its page asleep behind another app: the everyday
/// orders that need no screen. Everything else goes to its own AI, or waits for your tap.
public enum Asleep {
    public struct Order: Equatable, Sendable {
        public let action: String
        public var text = ""
        public var number: Int?
        public var hour: Int?
        public var minute: Int?
        public var kind: String?

        public init(_ action: String, text: String = "", number: Int? = nil, hour: Int? = nil, minute: Int? = nil, kind: String? = nil) {
            (self.action, self.text, self.number, self.hour, self.minute, self.kind) = (action, text, number, hour, minute, kind)
        }
    }

    public enum Meaning: Equatable, Sendable {
        case time, date, hello
        case order(Order)
    }

    private static let longest = 90_000 // seconds; a timer runs a day at most, InstantCommands checks it
    private static let count = "(\\d{1,4}|\\p{L}+)"
    private static let unit = "(sekunden?|minuten?|stunden?)"
    private static let clock = "(\\d{1,2})(?:[:.](\\d{2}))?(?: uhr(?: (\\d{1,2}))?)?"
    private static let numbers = [
        "ein": 1, "eine": 1, "einen": 1, "einer": 1, "zwei": 2, "drei": 3, "vier": 4, "fünf": 5, "sechs": 6, "sieben": 7, "acht": 8, "neun": 9, "zehn": 10,
        "elf": 11, "zwölf": 12, "fünfzehn": 15, "zwanzig": 20, "fünfundzwanzig": 25, "dreißig": 30, "vierzig": 40, "fünfundvierzig": 45, "fünfzig": 50, "sechzig": 60, "neunzig": 90,
    ]

    /// Sentences that always mean the same.
    private static let fixed: [(String, Meaning)] = [
        ("(?:sag mir )?(?:wie spät (?:ist es|es ist|haben wir)|wie ?viel uhr (?:ist es|es ist|haben wir)|(?:die )?uhrzeit)", .time),
        ("(?:sag mir )?(?:(?:welcher|was für ein) (?:tag|wochentag) ist(?: heute)?|(?:welches|was ist das|das) datum(?: ist)?(?: haben wir)?|(?:der|den) wievielte[nr]? (?:ist|haben wir))", .date),
        ("|hallo|hi|hey|bist du (?:da|wach|noch da)|hörst du mich", .hello),
        ("(?:wie ?viel akku (?:habe ich|hab ich|ist)(?: noch)?|wie voll ist (?:der|mein) akku|(?:der |mein )?akku(?:stand)?)", .order(.init("battery"))),
        ("(?:mach (?:die |das )?|schalte (?:die |das )?)?(?:taschenlampe|licht|lampe) (?:an|ein)", .order(.init("torch", number: 1))),
        ("(?:mach (?:die |das )?|schalte (?:die |das )?)?(?:taschenlampe|licht|lampe) aus", .order(.init("torch", number: 0))),
        ("(?:(?:mach|schalte) (?:das )?)?radio aus|stopp(?:e)? das radio", .order(.init("radiooff"))),
        ("(?:mach |stell )?(?:die |den |das )?(?:musik |ton |sound )?lauter", .order(.init("louder"))),
        ("(?:mach |stell )?(?:die |den |das )?(?:musik |ton |sound )?leiser", .order(.init("quieter"))),
        ("(?:mach (?:die )?)?musik (?:aus|stopp|pause)|pause|pausiere?(?: die musik)?|stopp(?:e)? die musik|(?:halt )?die musik an", .order(.init("pause"))),
        ("(?:mach (?:die )?)?musik (?:an|weiter)|spiel(?:e)?(?: die musik)? weiter|play", .order(.init("play"))),
        ("(?:nächste[rs]?|überspring(?:e)?|skip)(?: (?:lied|song|titel|das lied|den song))?|nächstes", .order(.init("next"))),
        ("(?:vorherige[rs]?|letzte[rs]?)(?: (?:lied|song|titel))|(?:lied |song )zurück", .order(.init("previous"))),
        ("was (?:läuft|spielt)(?: gerade| da)*|wie heißt (?:das lied|der song)", .order(.init("playing"))),
    ]

    /// Nil when it needs the page or an AI.
    public static func meaning(of heard: String) -> Meaning? {
        let said = plain(heard)
        if let match = fixed.first(where: { groups("(?:\($0.0))", said) != nil }) { return match.1 }
        return (timer(said) ?? reminder(said) ?? alarm(said) ?? volume(said) ?? shopping(said)).map(Meaning.order)
    }

    /// The order a small AI wrote: "[do: taschenlampe an]".
    public static func order(in answer: String) -> String? {
        guard let found = answer.range(of: "\\[do:[^\\]]{1,300}\\]?", options: .regularExpression) else { return nil }
        return answer[found].dropFirst(4).trimmingCharacters(in: CharacterSet(charactersIn: " ]"))
    }

    /// Without the name, "bitte" and the last mark, in small letters.
    static func plain(_ heard: String) -> String {
        var said = heard.lowercased()
        if let called = WakeRules.called(said), let end = called.firstIndex(where: { !$0.isLetter }) { said = String(called[end...]) } else if WakeRules.called(said) != nil { said = "" }
        said = said.replacingOccurrences(of: "\\b(?:bitte|mal|jetzt|kurz|denn|eigentlich|gerade eben)\\b", with: "", options: .regularExpression)
        said = said.replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
        return said.trimmingCharacters(in: CharacterSet(charactersIn: " ,.!?…"))
    }

    private static func timer(_ said: String) -> Order? {
        guard let g = groups("(?:(?:stell|stelle|mach|starte|setz|setze) )?(?:mir )?(?:einen |den )?(?:timer|kurzzeitwecker) (?:auf |für |von |in )?\(count) \(unit)(?: (?:für|mit namen) (.+))?", said), let time = seconds(g[1], g[2]) else { return nil }
        return .init("timer", text: big(g[3]), number: time)
    }

    private static func big(_ text: String) -> String { text.prefix(1).uppercased() + text.dropFirst() }

    private static func reminder(_ said: String) -> Order? {
        guard let g = groups("erinner(?:e)? mich in \(count) \(unit) (?:an |daran,? dass |daran,? )?(?:die |den |das |meine |meinen )?(.{2,200})", said), let time = seconds(g[1], g[2]) else { return nil }
        return .init("remindin", text: big(g[3]), number: time)
    }

    private static func alarm(_ said: String) -> Order? {
        guard let g = groups("(?:(?:(?:stell|stelle|mach|setz|setze) )?(?:mir )?(?:einen |den )?wecker (?:auf|um|für)|weck(?:e)? mich(?: um)?) \(clock)(?: morgens| früh)?", said),
              let hour = Int(g[1]), hour < 24 else { return nil }
        let minute = Int(g[2]) ?? Int(g[3]) ?? 0
        return minute < 60 ? .init("alarm", hour: hour, minute: minute) : nil
    }

    private static func volume(_ said: String) -> Order? {
        guard let g = groups("(?:(?:stell|stelle|mach) )?(?:die )?lautstärke (?:auf )?(\\d{1,3})(?: ?%| ?prozent)?", said), let percent = Int(g[1]), percent <= 100 else { return nil }
        return .init("volume", number: percent)
    }

    private static func shopping(_ said: String) -> Order? {
        guard let g = groups("(?:setz|setze|schreib|schreibe|pack|tu) (.{2,120}?) auf (?:die|meine) (einkaufsliste|liste|to-?do-?liste)", said) else { return nil }
        return .init("todo", text: big(g[1]), kind: g[2] == "einkaufsliste" ? "shopping" : nil)
    }

    private static func seconds(_ amount: String, _ unit: String) -> Int? {
        guard let n = Int(amount) ?? numbers[amount], n > 0 else { return nil }
        let time = n * (unit.hasPrefix("st") ? 3600 : unit.hasPrefix("m") ? 60 : 1)
        return time <= longest ? time : nil
    }

    /// The whole sentence and its groups; a group that isn't there is "".
    private static func groups(_ pattern: String, _ said: String) -> [String]? {
        guard let rule = try? NSRegularExpression(pattern: "^(?:\(pattern))$"),
              let found = rule.firstMatch(in: said, range: NSRange(said.startIndex..., in: said)) else { return nil }
        return (0..<found.numberOfRanges).map { Range(found.range(at: $0), in: said).map { String(said[$0]) } ?? "" }
    }
}

/// One finished sentence after the other, while an AI still writes.
public struct SentenceFeed: Sendable {
    private var rest = ""
    public private(set) var whole = ""
    public init() {}

    /// What can be said now. An order in brackets is never read out.
    public mutating func add(_ text: String) -> [String] {
        whole += text
        rest += text
        guard !whole.contains("[") else { return [] }
        var ready: [String] = []
        while let end = rest.range(of: "[.!?…](?=\\s)", options: .regularExpression) {
            let sentence = rest[..<end.upperBound].trimmingCharacters(in: .whitespacesAndNewlines)
            if sentence.range(of: "(?:^|\\s)(?:\\d{1,2}|z|B|ca|Dr|Nr|bzw|usw)\\.$", options: .regularExpression) != nil, rest[end.upperBound...].count < 60 { break }
            ready.append(sentence)
            rest = String(rest[end.upperBound...])
        }
        return ready
    }

    /// The last words, once it has finished.
    public mutating func end() -> String? {
        defer { rest = "" }
        let last = rest.trimmingCharacters(in: .whitespacesAndNewlines)
        return whole.contains("[") || last.isEmpty ? nil : last
    }
}
