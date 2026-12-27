import UIKit
import ReaperCore

/// Calls, messages and everything about your contacts. `run` gives what Reaper says, or nil when the AI should answer.
@MainActor
enum PeopleActions {
    /// Long enough to say who it calls before the call takes the sound away.
    private static let beforeCall: Duration = .seconds(2)
    /// More than one fits: the page shows these and does the same again with the one you pick.
    private(set) static var choices: [String] = []

    static func run(_ r: InstantCommands.Request, text: String, _ p: Phrases) async -> String? {
        guard let name = r.who else { return nil }
        switch r.action {
        case "call":
            later = nil
            let several = People.names(in: name)
            guard several.count > 1, case .nobody = await AddressBook.find(name) else { return await call(name, r.kind ?? "", isYours: r.careful != true, p) }
            // One call at a time: a message brings you to the next one.
            later = several.dropFirst().joined(separator: ", ")
            return await call(several[0], r.kind ?? "", isYours: r.careful != true, p)
        case "message":
            return await write(text, to: name, by: r.kind ?? "", p)
        case "contact" where r.kind == "birthday": return await birthday(name, p)
        case "contact":
            return await with(name, p) { name, number, _ in p.say("\(name): \(number)", "\(name): \(number)") }
        case "addcontact":
            guard PhoneNumber.url(text) != nil else { return nil }
            return await AddressBook.add(name, number: text) ? p.say("\(name) is in your contacts.", "\(name) steht in deinen Kontakten.") : noContacts(p)
        case "nickname":
            AddressBook.remember(name, as: text)
            return p.say("Got it. \(name) is \(text).", "Alles klar. \(name) ist \(text).")
        default: return nil
        }
    }

    static func forgetChoices() { choices = [] }
    /// Who comes after this call.
    private(set) static var later: String?

    // MARK: Calling
    private static func call(_ name: String, _ kind: String, isYours: Bool, _ p: Phrases) async -> String? {
        await with(name, landline: kind == "landline", p) { name, number, isSure in
            switch kind {
            case "facetime", "video":
                let link = URL(string: "\(kind == "video" ? "facetime" : "facetime-audio")://\(number)")
                return await open(link) ? p.say("FaceTime with \(name).", "FaceTime mit \(name).") : p.say("FaceTime doesn't work here.", "FaceTime geht hier nicht.")
            case "whatsapp", "chat":
                let chat = PhoneNumber.international(number, region: region).flatMap { URL(string: "https://wa.me/\($0)") }
                if kind == "whatsapp", isSure, isYours, Hands.mayAsk, let own = Direct.shortcut(for: name, .call) {
                    Task {
                        try? await Task.sleep(for: beforeCall)
                        if await Shortcuts.start(own) == .error { _ = await open(chat) }
                    }
                    return p.say("Calling \(name) on WhatsApp.", "Ich rufe \(name) über WhatsApp an.")
                }
                guard kind == "whatsapp" else { return await open(chat) ? p.say("Here is \(name).", "Hier ist \(name).") : nil }
                return await open(chat) ? p.say("Here is \(name). Tap the phone at the top.", "Hier ist \(name). Tipp oben auf den Hörer. Ohne Tippen geht es, wenn du \(name) bei „Reaper überall“ einrichtest.") : nil
            default: return await ring(name, number, isSure: isSure && isYours, p)
            }
        }
    }

    /// With Reaper's shortcut it rings at once. Without it, or when the name only sounded like it, you press call.
    private static func ring(_ name: String, _ number: String, isSure: Bool, _ p: Phrases) async -> String? {
        if isSure, Hands.isReady, Hands.mayAsk, UIDevice.current.userInterfaceIdiom == .phone {
            Task {
                try? await Task.sleep(for: beforeCall)
                if await Hands.use(.call(number, code: Hands.code)) == .error { _ = await open(PhoneNumber.url(number)) }
            }
            return p.say("Calling \(name).", "Ich rufe \(name) an.")
        }
        if await open(PhoneNumber.url(number)) { return p.say("Press call, then I ring \(name).", "Tipp auf Anrufen, dann klingelt es bei \(name).") }
        // An iPad without an iPhone nearby
        return await open(URL(string: "facetime-audio://\(number)")) ? p.say("FaceTime with \(name).", "FaceTime mit \(name).") : p.say("This device can't make calls.", "Dieses Gerät kann nicht telefonieren.")
    }

    // MARK: Writing
    private static func write(_ text: String, to who: String, by kind: String, _ p: Phrases) async -> String? {
        switch kind {
        case "telegram", "signal": return await chat(text, with: who, inSignal: kind == "signal", p)
        case "instagram", "snapchat": return await paste(text, for: who, in: kind.capitalized, p)
        default:
            guard let post = OutLinks.Post(rawValue: kind), post != .mail else { return nil }
            return await send(text, to: who, post, p)
        }
    }

    /// `spoken`: what it reads to you when the words themselves are an address. Then it always asks.
    static func send(_ text: String, to who: String, _ post: OutLinks.Post, spoken: String? = nil, _ p: Phrases) async -> String? {
        await withAll(who, p) { people in
            let whole = people.compactMap { one in (post == .sms ? one.number : PhoneNumber.international(one.number, region: region).map { "+\($0)" }).map { Hands.Receiver(name: one.name, number: $0) } }
            let isDirect = post == .whatsapp && people.allSatisfy { Direct.shortcut(for: $0.name, .message) != nil }
            if Hands.isReady || isDirect, Hands.mayAsk, whole.count == people.count {
                return Hands.ask(.init(text: text, spoken: spoken ?? text, to: whole, post: post, isSure: spoken == nil && people.allSatisfy(\.isSure)), p)
            }
            guard let first = people.first else { return nil }
            for way in [post, .sms] where await open(OutLinks.message(way, text, to: first.number, region: region)) {
                let tip = Hands.isReady ? "" : p.say(" With my shortcut I send it myself. Settings, Reaper everywhere.", " Mit meinem Kurzbefehl schicke ich selbst ab: Einstellungen, Reaper überall.")
                let others = people.dropFirst().map(\.name).joined(separator: ", ")
                let more = others.isEmpty ? "" : p.say(" For \(others) I need my shortcut, or tell me again.", " Für \(others) brauche ich meinen Kurzbefehl, oder du sagst es mir danach nochmal.")
                return p.say("It is written to \(first.name). You only press send.", "Steht, an \(first.name). Du tippst nur noch auf Senden.") + (more.isEmpty ? tip : more)
            }
            return nil
        }
    }

    /// The chat with your words in it, for when WhatsApp doesn't send by itself.
    static func openChat(_ letter: Hands.Letter, _ number: String) async -> Bool {
        await open(OutLinks.message(letter.post, letter.text, to: number, region: region))
    }

    /// Telegram takes your words along. Signal doesn't, so there they are ready to paste.
    private static func chat(_ text: String, with who: String, inSignal: Bool, _ p: Phrases) async -> String? {
        await withAll(who, p) { people in
            guard let one = people.first else { return nil }
            if inSignal { UIPasteboard.general.string = text }
            guard await open(inSignal ? OutLinks.signal(to: one.number, region: region) : OutLinks.telegram(text, to: one.number, region: region)) else {
                return p.say("That app isn't here.", "\(inSignal ? "Signal" : "Telegram") ist hier nicht installiert.")
            }
            return inSignal ? p.say("Here is \(one.name). Paste and send.", "Hier ist \(one.name). Dein Text ist kopiert: einfügen und senden.")
                : p.say("It is written to \(one.name). You only press send.", "Steht, an \(one.name). Du tippst nur noch auf Senden.")
        }
    }

    /// These apps let nobody open a chat from outside.
    private static func paste(_ text: String, for who: String, in app: String, _ p: Phrases) async -> String? {
        UIPasteboard.general.string = text
        guard let link = AppLinks.find(app), await open(link.url) else { return p.say("\(app) isn't here. Your words are copied.", "\(app) ist hier nicht installiert. Dein Text ist kopiert.") }
        return p.say("Your words are copied. Open the chat with \(who), paste and send.", "Dein Text ist kopiert. Öffne den Chat mit \(who), einfügen, senden.")
    }

    // MARK: Asking the contacts
    private static func birthday(_ name: String, _ p: Phrases) async -> String? {
        guard let (name, day) = await AddressBook.birthday(of: name), let date = Calendar.current.nextDate(after: Calendar.current.startOfDay(for: Date()).addingTimeInterval(-1), matching: DateComponents(month: day.month, day: day.day, hour: 0), matchingPolicy: .nextTime) else { return nil }
        let left = (Calendar.current.dateComponents([.day], from: Calendar.current.startOfDay(for: Date()), to: date).day ?? 0)
        if left == 0 { return p.say("\(name): today!", "\(name) hat heute Geburtstag!") }
        let when = date.formatted(Date.FormatStyle(locale: Locale(identifier: p.say("en_US", "de_DE"))).day().month(.wide))
        return p.say("\(name): \(when), in \(left) days.", "\(name) hat am \(when) Geburtstag, in \(left) \(left == 1 ? "Tag" : "Tagen").")
    }

    private static func with(_ name: String, landline: Bool = false, _ p: Phrases, _ act: @MainActor (String, String, Bool) async -> String?) async -> String? {
        switch await AddressBook.find(name, landline: landline) {
        case .one(let name, let number, let isSure): return await act(name, number, isSure)
        case .several(let names):
            choices = Array(names.prefix(4))
            return p.say("Which one: \(choices.joined(separator: ", "))?", "Wen meinst du: \(choices.joined(separator: ", "))?")
        case .nobody where AddressBook.isPartial:
            return p.say("I can't see \(name). You only share some contacts with me. Allow all of them in the Settings app.", "\(name) sehe ich nicht. Du hast mir nur einzelne Kontakte erlaubt. Gib mir in den Einstellungen alle frei.")
        case .nobody: return p.say("I can't find \(name) with a number in your contacts.", "\(name) finde ich nicht mit Nummer in deinen Kontakten.")
        case .notAllowed: return noContacts(p)
        }
    }

    private struct Found {
        let name: String
        let number: String
        let isSure: Bool
    }

    /// One name, or "Max, Lisa und Papa". Nobody gets anything until all of them are found.
    private static func withAll(_ who: String, _ p: Phrases, _ act: @MainActor ([Found]) async -> String?) async -> String? {
        let several = People.names(in: who)
        guard several.count > 1, case .nobody = await AddressBook.find(who) else {
            return await with(who, p) { await act([Found(name: $0, number: $1, isSure: $2)]) }
        }
        var all: [Found] = []
        for (at, name) in several.enumerated() {
            guard case .one(let full, let number, let isSure) = await AddressBook.find(name) else {
                let answer = await with(name, p) { _, _, _ in nil }
                // Your pick must bring the others along.
                choices = choices.map { pick in several.enumerated().map { $0.offset == at ? pick : $0.element }.joined(separator: ", ") }
                return answer
            }
            if !all.contains(where: { $0.number == number }) { all.append(Found(name: full, number: number, isSure: isSure)) }
        }
        return await act(all)
    }

    private static func noContacts(_ p: Phrases) -> String {
        p.say("Please allow Reaper your contacts in the Settings app first.", "Bitte erlaube Reaper zuerst deine Kontakte in den Einstellungen.")
    }

    private static var region: String { Locale.current.region?.identifier ?? "" }

    private static func open(_ url: URL?) async -> Bool {
        guard let url else { return false }
        return await UIApplication.shared.open(url)
    }
}
