import UIKit
import ReaperCore
import WebKit

/// What a command answers the page with when it fails: the page shows these words, or reads the code in them.
struct Refusal: Error {
    let reason: String
    init(_ reason: String) { self.reason = reason }
}

/// Answers the page's commands (frontend/src/lib): the iPhone's side of Android's Kotlin plugins.
@MainActor
final class Bridge: NSObject, WKScriptMessageHandlerWithReply {
    nonisolated static let name = "reaper"
    nonisolated static var version: String { Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "0" }

    private let ears = Ears()
    private let mouth = Mouth()
    private let brain = Brain()
    private let mind = Mind(files: .shared)
    private lazy var handsFree = HandsFree(ears: ears)
    private let commands = InstantCommands()
    private lazy var sleepMind = SleepMind { [weak self] command, args in
        guard let self else { return nil }
        return try await self.answer(command, args)
    }
    private lazy var standIn = StandIn(whole: sleepMind, mind: mind, commands: commands) { [weak self] text in
        guard let self else { return }
        await self.mouth.speak(text, language: self.language, male: self.isMale, speed: self.speed)
    }
    private var (language, speed, isMale) = ("de-DE", 1.0, true) // as the page last wanted it
    private let agenda = Agenda()
    private weak var webView: WKWebView?
    private var thinking: UInt32? // the answer Reaper's own AI is giving

    func attach(_ webView: WKWebView) {
        self.webView = webView
        handsFree.isQuiet = { [weak self] in
            guard let self else { return false }
            return !self.ears.isListening && !self.mouth.isTalking && !self.mind.isBusy && !self.standIn.isAnswering
        }
        handsFree.onSilence = { [weak self] in self?.takeOver() }
        Calls.onCall = { [weak webView] in webView?.evaluateJavaScript("window.dispatchEvent(new Event('reaper-call'))", completionHandler: nil) }
    }

    /// The page is gone: nobody waits for these answers any more.
    func reset() {
        handsFree.turn(false, page: nil) // the new page switches it on again
        ears.stop()
        mouth.stop()
        brain.stop()
        mind.stop()
        UIApplication.shared.isIdleTimerDisabled = false
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) async -> (Any?, String?) {
        let origin = message.frameInfo.securityOrigin
        guard message.frameInfo.isMainFrame, origin.protocol == WebHostController.scheme, origin.host == WebHostController.home.host,
              let body = message.body as? [String: Any], let command = body["command"] as? String, let args = body["args"] as? String else {
            return (nil, "Not allowed")
        }
        do {
            guard let reply = try await answer(command, Data(args.utf8)) else { return (NSNull(), nil) }
            return (reply, nil)
        } catch let refusal as Refusal {
            return (nil, refusal.reason)
        } catch is DecodingError {
            return (nil, "Bad request")
        } catch {
            return (nil, "failed") // never the message: it may hold an address
        }
    }

    private func answer(_ command: String, _ args: Data) async throws -> [String: Any]? {
        let parts = command.split(separator: "|", maxSplits: 1).map(String.init)
        guard parts.count == 2 else { throw Refusal("Unknown command") }
        switch parts[0] {
        case "plugin:reapervoice": return try await voice(parts[1], args)
        case "plugin:reaperbrain": return try await think(parts[1], args)
        case "plugin:reapercommand": return try await act(parts[1], args)
        case "plugin:reaperupdate" where parts[1] == "state": return ["version": Self.version, "abis": [String](), "ready": ""]
        case "plugin:reaperpilot": return try pilot(parts[1])
        default: throw Refusal("Unknown command")
        }
    }

    private func read<T: Decodable>(_ data: Data) throws -> T { try JSONDecoder().decode(T.self, from: data) }

    // MARK: Voice
    private struct Listen: Decodable { let lang: String; let kept: String? }
    private struct Speak: Decodable { let text: String; let lang: String; let male: Bool; let rate: Double }
    private struct Picture: Decodable { let gray: Data; let width: Int }

    private func voice(_ command: String, _ args: Data) async throws -> [String: Any]? {
        switch command {
        case "listen":
            let a: Listen = try read(args)
            mouth.rest()
            return ["text": try await ears.listen(language: a.lang)]
        case "speak":
            let a: Speak = try read(args)
            (speed, isMale) = (a.rate, a.male)
            await mouth.speak(a.text, language: a.lang, male: a.male, speed: a.rate)
            return nil
        case "prepare":
            let a: Speak = try read(args)
            mouth.prepare(a.text, language: a.lang, male: a.male, speed: a.rate)
            return nil
        case "wake": // answers when somebody called Reaper
            let a: Listen = try read(args)
            mouth.rest()
            language = a.lang
            if let kept = a.kept { sleepMind.know(kept) }
            let sentence = try await hearWhileAsleep(first: try await ears.waitForName(language: a.lang))
            return ["text": sentence, "missed": standIn.takeMissed(), "learned": sleepMind.takeLearned()]
        case "handsfree":
            let a: Awake = try read(args)
            handsFree.turn(a.on, page: webView)
            return nil
        case "stop":
            ears.stop()
            mouth.stop()
            return nil
        case "qr":
            let a: Picture = try read(args)
            return ["text": try QRReader.text(gray: a.gray, width: a.width)]
        default: throw Refusal("Unknown command")
        }
    }

    /// While iOS keeps the page asleep, Reaper answers here and listens again. Gives the first sentence the page can hear itself.
    private func hearWhileAsleep(first: String) async throws -> String {
        var sentence = first
        while !sentence.isEmpty, await handsFree.pageSleeps() {
            let asks = await standIn.answer(sentence, Phrases(code: String(language.prefix(2))))
            mouth.rest()
            // "Abschicken?" "Ja": to a question you answer without the name.
            let reply = asks ? try? await ears.listen(language: language) : nil
            sentence = if let reply, !reply.isEmpty { reply } else { try await ears.waitForName(language: language) }
        }
        return sentence
    }

    /// The page fell asleep before it had answered: Reaper says so, and listens itself from here on.
    private func takeOver() {
        Task {
            let p = Phrases(code: String(language.prefix(2)))
            await mouth.speak(p.say("I dozed off for a moment. Ask me again.", "Ich war kurz weg. Frag mich nochmal."), language: language, male: isMale, speed: speed)
            guard !ears.isListening, let sentence = try? await ears.waitForName(language: language),
                  let mine = try? await hearWhileAsleep(first: sentence), !mine.isEmpty else { return }
            Calls.make(mine)
        }
    }

    // MARK: Brain
    private struct Cloud: Decodable { let url: String; let key: String; let body: String; let onData: ChannelID }
    private struct Which: Decodable { let id: UInt32? }
    private struct Address: Decodable { let url: String }
    private struct Page: Decodable { let page: String }
    private struct Secret: Decodable { let data: String }
    private struct Line: Decodable {
        let role: String
        let text: String
        var turn: ChatFormat.Turn { .init(isReaper: role == "assistant", text: text) }
    }
    private struct Rules: Decodable { let system: String; let examples: [Line] }
    private struct Ask: Decodable { let system: String; let examples: [Line]; let turns: [Line]; let ask: String; let image: Data; let longest: Int; let onData: ChannelID }

    private func think(_ command: String, _ args: Data) async throws -> [String: Any]? {
        switch command {
        case "cloud":
            let a: Cloud = try read(args)
            try await stream(to: a.onData) { try await self.brain.cloud(id: a.onData.value, url: a.url, key: a.key, body: a.body, onText: $0) }
        case "aistop":
            let a: Which = try read(args)
            brain.stop(a.id)
            if a.id == nil || a.id == thinking { mind.stop() }
        case "warm":
            let a: Address = try read(args)
            brain.warm(a.url)
        case "open":
            let a: Page = try read(args)
            guard let url = KeyPages.url(a.page) else { throw Refusal("Unknown page") }
            guard await UIApplication.shared.open(url) else { throw Refusal("I couldn’t open that.") }
        case "paste": return ["text": UIPasteboard.general.string ?? ""]
        case "vaultget": return ["data": try Vault.read()]
        case "vaultset":
            let a: Secret = try read(args)
            try Vault.write(a.data)
        case "gemmastatus":
            let now = await MindFiles.shared.status()
            return ["state": OwnModel.file == nil ? now.state.rawValue : MindFiles.State.ready.rawValue, "gemma": now.state.rawValue, "own": OwnModel.name, "done": now.done, "lowMemory": MindRules.isLow(memory: ProcessInfo.processInfo.physicalMemory), "bytes": MindFiles.shared.bytes]
        case "gemmaget": try MindFiles.shared.get()
        case "gemmadelete":
            mind.stop()
            mind.forget()
            MindFiles.shared.delete()
        case "gemmarest": mind.rest()
        case "ownmodel": return ["picked": try await OwnModel.pick(over: webView, mind: mind)]
        case "ownmodeldelete":
            mind.stop()
            mind.forget()
            OwnModel.remove()
        case "gemmawarm":
            let a: Rules = try read(args)
            await mind.warm(.init(rules: a.system, examples: a.examples.map(\.turn)))
        case "gemma": try await ask(try read(args))
        default: throw Refusal("Unknown command")
        }
        return nil
    }

    private func ask(_ a: Ask) async throws {
        let opening = ChatFormat.Opening(rules: a.system, examples: a.examples.map(\.turn))
        let question = Mind.Question(opening: opening, talk: a.turns.map(\.turn), ask: a.ask, picture: a.image.isEmpty ? nil : a.image, longest: min(max(a.longest, 50), 900))
        thinking = a.onData.value
        try await stream(to: a.onData) { try await self.mind.answer(question, onText: $0) }
    }

    /// Text goes to the page as it arrives, in order. The end goes the same way, so it can't overtake the last words.
    private func stream(to channel: ChannelID, _ work: @escaping (@escaping @MainActor (String) -> Void) async throws -> Void) async throws {
        var index = 0
        func send(_ script: String) {
            index += 1
            if channel.value >= SleepRules.firstChannel { return sleepMind.run(script) }
            webView?.evaluateJavaScript(script, completionHandler: nil)
        }
        defer { send(channel.closing(index: index)) }
        try await work { send(channel.script(index: index, message: ["text": $0])) }
        send(channel.script(index: index, message: ["end": true]))
    }

    // MARK: Instant commands
    private struct Lookup: Decodable { let kind: String; let query: String }
    private struct Days: Decodable { let day: String }
    private struct Awake: Decodable { let on: Bool }
    private struct Feel: Decodable { let hard: Bool }
    private struct File: Decodable { let name: String; let text: String }

    private func act(_ command: String, _ args: Data) async throws -> [String: Any]? {
        switch command {
        case "run":
            guard let said = await commands.run(try read(args)) else { return [:] }
            return ["said": said, "asks": Hands.isAsking || Appointments.isAsking, "sure": Hands.isSure, "choices": PeopleActions.choices]
        case "gethands":
            try Hands.get(over: webView)
            return nil
        case _ where command.hasPrefix("direct"): return try await Direct.act(command, args)
        case _ where command.hasPrefix("project"): return try await Projects.act(command, args, over: webView)
        case "testhands": return ["works": await Hands.test()]
        case "lookup":
            let a: Lookup = try read(args)
            return ["page": try await Lookups.page(kind: a.kind, query: a.query)]
        case "agenda":
            let a: Days = try read(args)
            guard let day = AgendaDay(rawValue: a.day) else { return ["items": try await agenda.lines(on: a.day)] }
            return ["items": try await agenda.lines(day)]
        case "here": return await Whereabouts.town()
        case "called": // by Siri, the Action button or a shortcut
            guard let question = Calls.take() else { return [:] }
            return ["question": question]
        case "screen": return ["text": try await commands.phone.screenshot()]
        case "awake": // the page switches it off again when the mission ends
            let a: Awake = try read(args)
            UIApplication.shared.isIdleTimerDisabled = a.on
            return nil
        case "feel":
            let a: Feel = try read(args)
            UIImpactFeedbackGenerator(style: a.hard ? .heavy : .light).impactOccurred()
            return nil
        case "share":
            let a: File = try read(args)
            try Sharer.share(name: a.name, text: a.text, over: webView)
            return nil
        default: throw Refusal("Unknown command")
        }
    }

    // MARK: Pilot: Apple lets no app use another one
    private func pilot(_ command: String) throws -> [String: Any]? {
        switch command {
        case "state": return ["state": "old"]
        case "lessons": return ["lessons": [Any]()]
        case "halt": return nil
        default: throw Refusal("off")
        }
    }
}
