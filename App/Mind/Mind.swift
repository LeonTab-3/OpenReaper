import os
import UIKit
import ReaperCore

/// Reaper's own AI: runs on the phone, needs no key and no internet. One answer at a time.
@MainActor
final class Mind {
    struct Question {
        let opening: ChatFormat.Opening
        let talk: [ChatFormat.Turn]
        let ask: String
        let picture: Data?
        let longest: Int
    }

    /// Where it thinks. iOS lets no app use the graphics chip once another app is in front.
    private enum Place { case graphics, processor }

    /// Tells a running answer to end. Read from the thinking thread.
    private final class Halt: @unchecked Sendable {
        private let lock = NSLock()
        private var isSet = false
        var isOn: Bool { lock.withLock { isSet } }
        func set() { lock.withLock { isSet = true } }
    }

    /// Only ever touched on `queue`.
    private final class Head: @unchecked Sendable {
        var mind: LocalMind?
        var rules = LocalMind.Rules()
        var file: URL?
    }

    private static let mostTries = 3
    private static let lingers: Duration = .seconds(180) // behind another app it gives its memory back this long after an answer
    private static let threads: Int32 = 2 // iOS ends an app that keeps the processor too busy in the background
    private let files: MindFiles
    private let queue = DispatchQueue(label: "com.ultron.phone.ios.mind", qos: .userInitiated)
    private let head = Head()
    private var halt = Halt()
    private var asked = 0
    private var answers = 0
    var isBusy: Bool { answers > 0 }
    private var isAway = false // another app is in front
    private var opening: ChatFormat.Opening?
    private var graphicsFailed = false
    private var isResting = false // you switched it off

    init(files: MindFiles) {
        self.files = files
        let center = NotificationCenter.default
        for (name, act) in [
            (UIApplication.didEnterBackgroundNotification, { (m: Mind) in m.moved(away: true) }),
            (UIApplication.willEnterForegroundNotification, { (m: Mind) in m.moved(away: false) }),
            (UIApplication.didReceiveMemoryWarningNotification, { (m: Mind) in m.forget() }),
        ] {
            _ = center.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
                MainActor.assumeIsolated { if let self { act(self) } }
            }
        }
    }

    private var place: Place {
        #if targetEnvironment(simulator)
        return .processor
        #else
        return graphicsFailed || isAway ? .processor : .graphics
        #endif
    }

    /// Loads it and reads the rules ahead, so the first answer comes at once.
    func warm(_ opening: ChatFormat.Opening) async {
        self.opening = opening
        isResting = false
        guard !isBusy, let brain = files.brain else { return }
        let halt = self.halt
        _ = try? await think(brain, place, halt) { mind in try mind.prepare(opening) { halt.isOn } }
    }

    /// Loads a model once, to see whether it works here. What is wrong with it, or nil.
    func trouble(with model: URL) async -> String? {
        stop()
        do {
            try await think(model, place, Halt()) { _ in }
            return nil
        } catch { return Self.words(for: error, isNew: true) }
    }

    /// Switched off: it answers nobody and gives its memory back.
    func rest() {
        isResting = true
        stop()
        forget()
    }

    /// Without the page it knows the rules from the last time.
    var canAnswerAlone: Bool { !isResting && opening != nil && files.brain != nil }

    func answerAlone(_ ask: String, talk: [ChatFormat.Turn], longest: Int, onText: @escaping @MainActor (String) -> Void) async throws {
        guard canAnswerAlone, let opening else { throw Refusal("My own AI isn’t on this phone yet.") }
        try await answer(.init(opening: opening, talk: talk, ask: ask, picture: nil, longest: longest), onText: onText)
    }

    /// Stops the answer that is being given.
    func stop() {
        asked += 1
        halt.set()
    }

    /// `onText` gets the answer as it grows. A stopped answer ends with "Stopped".
    func answer(_ q: Question, onText: @escaping @MainActor (String) -> Void) async throws {
        guard let brain = files.brain else { throw Refusal("My own AI isn’t on this phone yet.") }
        if ProcessInfo.processInfo.thermalState == .critical { throw Refusal("The device is too hot right now. Give it a few minutes.") }
        stop() // one at a time
        let mine = asked
        answers += 1
        opening = q.opening
        isResting = false
        defer {
            answers -= 1
            if isAway { forgetSoon() }
        }
        var said = ""
        for attempt in 1...Self.mostTries {
            let halt = Halt()
            self.halt = halt
            let place = self.place
            let task = LocalMind.Question(opening: q.opening, talk: q.talk, ask: q.ask, picture: q.picture, begun: said, longest: q.longest)
            let (words, more) = AsyncStream.makeStream(of: String.self)
            async let end: Void = think(brain, place, halt) { mind in
                defer { more.finish() }
                if task.picture != nil { try Self.check(MindRules.roomToSee) }
                try mind.answer(task, isStopped: { halt.isOn }) { more.yield($0) }
            } onFail: { more.finish() }
            for await text in words where mine == asked {
                said += text
                onText(text)
            }
            do {
                try await end
                return
            } catch {
                guard mine == asked else { throw Refusal("Stopped") }
                if case LocalMind.Trouble.broken = error, place == .graphics { graphicsFailed = !isAway }
                // You left Reaper, or came back: it goes on in the other place, from the same word.
                if case LocalMind.Trouble.stopped = error, attempt < Self.mostTries { continue }
                if case LocalMind.Trouble.broken = error, attempt < Self.mostTries { continue }
                throw Refusal(Self.words(for: error))
            }
        }
    }

    private static func words(for error: Error, isNew: Bool = false) -> String {
        switch error {
        case LocalMind.Trouble.format: return "I don’t know how to talk to this model. Gemma, Qwen, Llama and Mistral work."
        case LocalMind.Trouble.load where isNew: return "This model doesn’t load here. Try another one."
        case LocalMind.Trouble.memory: return "The phone is short of memory. Close other apps and try again."
        case LocalMind.Trouble.picture: return "My own AI can’t see pictures on this phone."
        default: return "My own AI stumbled. Ask me again."
        }
    }

    /// Runs `work` with the AI loaded for that place. What it knows about the rules moves along.
    private func think(_ brain: URL, _ place: Place, _ halt: Halt, _ work: @escaping @Sendable (LocalMind) throws -> Void, onFail: @escaping @Sendable () -> Void = {}) async throws {
        let eyes = files.eyes
        let head = self.head
        try await withCheckedThrowingContinuation { (done: CheckedContinuation<Void, Error>) in
            queue.async {
                do {
                    if head.mind?.usesGPU != (place == .graphics) || head.mind?.file != brain {
                        head.mind = nil
                        if head.file != brain { head.rules = .init() } // another model reads them differently
                        head.file = brain
                        try Self.check(MindRules.roomToThink)
                        head.mind = try LocalMind(file: brain, eyes: eyes, usesGPU: place == .graphics, threads: Self.threads, rules: head.rules)
                    }
                    guard let mind = head.mind else { throw LocalMind.Trouble.load }
                    defer { head.rules = mind.rules }
                    try work(mind)
                    done.resume()
                } catch {
                    if case LocalMind.Trouble.stopped = error {} else { head.mind = nil } // broken for good: load it anew
                    onFail()
                    done.resume(throwing: error)
                }
            }
        }
    }

    nonisolated private static func check(_ room: Int) throws {
        #if !targetEnvironment(simulator)
        if os_proc_available_memory() < room { throw LocalMind.Trouble.memory }
        #endif
    }

    /// Another app came to the front, or Reaper did.
    private func moved(away: Bool) {
        isAway = away
        halt.set()
        guard !isBusy else { return }
        halt = Halt()
        // Behind another app the memory belongs to that one. Called by its name, Reaper loads its AI again in a moment.
        if away { return forget() }
        if let opening { Task { await warm(opening) } }
    }

    private func forgetSoon() {
        let mine = asked
        Task { [weak self] in
            try? await Task.sleep(for: Self.lingers)
            if let self, self.isAway, mine == self.asked { self.forget() }
        }
    }

    /// Gives the memory back. The next question loads it again.
    func forget() {
        guard !isBusy else { return }
        let head = self.head
        queue.async { head.mind = nil }
    }
}
