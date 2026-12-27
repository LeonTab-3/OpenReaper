import UIKit
import ReaperCore

/// Reaper's own shortcut (Shortcut/make.py): the switches Apple gives no app, and messages that leave once you said yes.
@MainActor
enum Hands {
    private static let name = "OpenReaper"
    private static let readyKey = "hands.ready.openreaper"
    private static let codeKey = "hands.code"
    private static let patience: TimeInterval = 60

    struct Letter {
        let text: String
        let spoken: String
        let to: [Receiver]
        let post: OutLinks.Post
        /// The name is written just like you said it.
        let isSure: Bool
        let written = Date()
        var names: String { to.map(\.name).joined(separator: ", ") }
    }
    struct Receiver {
        let name: String
        let number: String
    }
    /// Read out to you, and waiting for your yes. Exactly this is sent, or nothing.
    private static var letter: Letter?

    static var isAsking: Bool { letter != nil }
    static var isSure: Bool { letter?.isSure ?? false }
    /// Off after a tap on a notification: the page isn't listening for a yes then.
    static var mayAsk = true
    /// You moved on: a later yes must not send it.
    static func forget() { letter = nil }

    /// Set by a test run that came back.
    static var isReady: Bool { UserDefaults.standard.bool(forKey: readyKey) }

    /// Other apps can start the shortcut too. Without this code it sends nothing on its own.
    static var code: String {
        if let known = UserDefaults.standard.string(forKey: codeKey) { return known }
        let new = HandOrder.newCode()
        UserDefaults.standard.set(new, forKey: codeKey)
        return new
    }

    /// Hands the shortcut to Apple's Shortcuts app, with the code ready to paste.
    static func get(over view: UIView?) throws {
        guard let file = Bundle.main.url(forResource: name, withExtension: "shortcut") else { throw Refusal("The shortcut is missing.") }
        UIPasteboard.general.string = code
        try Sharer.share(copyOf: file, over: view)
    }

    static func test() async -> Bool {
        let works = await use(.test(code: code)) == .done
        UserDefaults.standard.set(works, forKey: readyKey)
        return works
    }

    static func use(_ order: HandOrder, mayFail: Bool = false) async -> Door.Outcome? {
        guard UIApplication.shared.applicationState != .background, let json = order.json else { return nil }
        let outcome = await Shortcuts.start(name, input: json)
        if outcome == .error, !mayFail { UserDefaults.standard.set(false, forKey: readyKey) } // deleted or renamed
        return outcome
    }

    static func lock(_ p: Phrases) -> String {
        guard isReady, let json = HandOrder.lock(code: code).json else { return p.say("I need my shortcut for that. Settings, Reaper everywhere.", "Dafür brauche ich meinen Kurzbefehl. Er steht in den Einstellungen unter „Reaper überall“.") }
        Task { _ = await Shortcuts.start(name, input: json) } // a locked phone can't come back to Reaper
        return p.say("Locking.", "Ich sperre.")
    }

    // MARK: Messages
    static func ask(_ letter: Letter, _ p: Phrases) -> String {
        self.letter = letter
        return p.say("To \(letter.names): \(letter.spoken). Send it?", "An \(letter.names): \(letter.spoken). Abschicken?")
    }

    static func answer(yes: Bool, _ p: Phrases) async -> String? {
        defer { letter = nil }
        guard let letter, Date().timeIntervalSince(letter.written) < patience else { return nil }
        guard yes else { return p.say("Not sent.", "Okay, nicht gesendet.") }
        // One after the other, so it knows who has got it.
        for (at, one) in letter.to.enumerated() {
            if at > 0 { await untilInFront() }
            if let trouble = await send(letter, to: one, p) { return trouble + left(letter.to.dropFirst(at + 1).map(\.name), p) }
        }
        return p.say("Handed over, to \(letter.names).", "Ist raus, an \(letter.names).")
    }

    /// Nil when it went out, else what to tell you.
    private static func send(_ letter: Letter, to one: Receiver, _ p: Phrases) async -> String? {
        let isChat = letter.post == .whatsapp
        if isChat, let own = Direct.shortcut(for: one.name, .message) {
            switch await Shortcuts.start(own, input: letter.text) {
            case .done: return nil
            case .cancel: return p.say("Not sent to \(one.name).", "An \(one.name) nicht gesendet.")
            case .error: // it may be gone or renamed. Never send twice: from here on you press send
                _ = await PeopleActions.openChat(letter, one.number)
                return p.say("Your shortcut “\(own)” didn't work. The chat is open, press send.", "Dein Kurzbefehl „\(own)“ ging nicht. Der Chat ist offen, tipp auf Senden.")
            case nil: return p.say("I don't know if \(one.name) got it. Please look in the chat.", "Ich weiß nicht, ob es bei \(one.name) angekommen ist. Schau bitte kurz im Chat nach.")
            }
        }
        switch await use(.message(letter.text, to: one.number, whatsapp: isChat, code: code), mayFail: isChat) {
        case .done: return nil
        case .cancel: return p.say("Not sent to \(one.name).", "An \(one.name) nicht gesendet.")
        case .error where isChat: // not every WhatsApp lets a shortcut send
            guard await PeopleActions.openChat(letter, one.number) else { return p.say("WhatsApp didn't take it.", "WhatsApp hat es nicht angenommen.") }
            return p.say("WhatsApp didn't let me send. The chat with \(one.name) is open, press send.", "WhatsApp hat mich nicht senden lassen. Der Chat mit \(one.name) ist offen, tipp auf Senden.")
        default: return p.say("I don't know if \(one.name) got it. Please look in the chat.", "Ich weiß nicht, ob es bei \(one.name) angekommen ist. Schau bitte kurz im Chat nach.")
        }
    }

    private static func left(_ names: [String], _ p: Phrases) -> String {
        names.isEmpty ? "" : p.say(" Nothing went to \(names.joined(separator: ", ")) yet.", " An \(names.joined(separator: ", ")) ging noch nichts raus.")
    }

    /// The Shortcuts app hands back to Reaper, which takes iOS a moment.
    private static func untilInFront() async {
        for _ in 0..<30 where UIApplication.shared.applicationState != .active { try? await Task.sleep(for: .milliseconds(100)) }
    }
}
