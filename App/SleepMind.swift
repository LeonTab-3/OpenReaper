import Foundation
import JavaScriptCore
import ReaperCore

/// Reaper's whole understanding without the page: web/asleep.js (frontend/src/asleep), run by the app itself while iOS
/// keeps the page asleep behind another app. It asks the same Bridge.swift for everything it does.
@MainActor
final class SleepMind {
    typealias Act = @MainActor (String, Data) async throws -> [String: Any]?
    private static let patience: Duration = .seconds(50)
    private static let longestPage = 400_000
    private let act: Act
    /// What the page knew last, as frontend/src/asleep/kept.ts packed it.
    private var kept = ""
    /// The page may know more than what `open` got last.
    private var isStale = true
    private var context: JSContext?
    private var waiting: [Int: CheckedContinuation<String, Never>] = [:]
    private var onLine: ((String) -> Void)?
    private var asked = 0
    /// What the page has to learn afterwards.
    private var learned = ""

    init(act: @escaping Act) { self.act = act }

    /// The page may fall asleep now. What it hasn't taken back yet is newer than this.
    func know(_ kept: String) {
        guard learned.isEmpty else { return }
        (self.kept, isStale) = (kept, true)
        guard context == nil else { return }
        Task { _ = opened() } // now, not when you are waiting for an answer
    }

    /// Runs a script of Bridge.swift's: the words of an AI as they come.
    func run(_ script: String) { context?.evaluateScript(script) }

    /// The page is awake again and takes over.
    func takeLearned() -> String {
        defer { (learned, isStale) = ("", true) }
        return learned
    }

    /// `onLine` gets the answer sentence by sentence. Nil when it can't think: the file is missing or broke.
    func hear(_ text: String, onLine: @escaping (String) -> Void) async -> SleepRules.Reply? {
        guard let mind = opened() else { return nil }
        asked += 1
        let mine = asked
        self.onLine = onLine
        let late = Task { [weak self] in
            try? await Task.sleep(for: Self.patience)
            self?.finish(mine, "")
        }
        let json = await withCheckedContinuation { done in
            waiting[mine] = done
            _ = mind.invokeMethod("hear", withArguments: [mine, text])
        }
        late.cancel()
        self.onLine = nil
        guard let reply = SleepRules.reply(json) else { return nil }
        learned = json
        return reply
    }

    private func finish(_ id: Int, _ json: String) { waiting.removeValue(forKey: id)?.resume(returning: json) }

    /// Its mind with what the page knew last. Loading takes a moment, so it is loaded only once.
    private func opened() -> JSValue? {
        guard let mind = context?.objectForKeyedSubscript("reaperMind") ?? loaded() else { return nil }
        guard isStale else { return mind }
        isStale = false
        _ = mind.invokeMethod("open", withArguments: [kept.isEmpty ? "{}" : kept])
        return mind
    }

    private func loaded() -> JSValue? {
        guard let file = Bundle.main.url(forResource: "asleep", withExtension: "js", subdirectory: "web"),
              let script = try? String(contentsOf: file, encoding: .utf8), let fresh = JSContext() else { return nil }
        give(fresh)
        fresh.evaluateScript(script, withSourceURL: file)
        guard let mind = fresh.objectForKeyedSubscript("reaperMind"), mind.isObject else { return nil }
        context = fresh
        return mind
    }

    /// The names frontend/src/asleep/world.ts expects. JavaScriptCore calls them here, on the main thread.
    private func give(_ context: JSContext) {
        let call: @convention(block) (String, String, Int) -> Void = { [weak self] command, args, id in
            MainActor.assumeIsolated { self?.call(command, args, id) }
        }
        let load: @convention(block) (String, Int) -> Void = { [weak self] address, id in
            MainActor.assumeIsolated { self?.load(address, id) }
        }
        let wait: @convention(block) (Double, Int) -> Void = { [weak self] milliseconds, id in
            MainActor.assumeIsolated { self?.wait(milliseconds, id) }
        }
        let random: @convention(block) (Int) -> [Int] = { count in
            (0..<min(max(count, 0), 256)).map { _ in Int(UInt32.random(in: .min ... .max)) }
        }
        let say: @convention(block) (String) -> Void = { [weak self] line in
            MainActor.assumeIsolated { self?.onLine?(line) }
        }
        let done: @convention(block) (Int, String) -> Void = { [weak self] id, json in
            MainActor.assumeIsolated { self?.finish(id, json) }
        }
        // As objects: inside a Swift `Any` JavaScriptCore would not see that they can be called.
        let all: [(String, AnyObject)] = [
            ("__reaperCall", unsafeBitCast(call, to: AnyObject.self)), ("__reaperLoad", unsafeBitCast(load, to: AnyObject.self)),
            ("__reaperWait", unsafeBitCast(wait, to: AnyObject.self)), ("__reaperRandom", unsafeBitCast(random, to: AnyObject.self)),
            ("__reaperSay", unsafeBitCast(say, to: AnyObject.self)), ("__reaperDone", unsafeBitCast(done, to: AnyObject.self)),
        ]
        for (name, block) in all { context.setObject(block, forKeyedSubscript: name as NSString) }
    }

    private func call(_ command: String, _ args: String, _ id: Int) {
        Task {
            do { settle(id, true, try await act(command, Data(args.utf8))) }
            catch { settle(id, false, (error as? Refusal)?.reason ?? "failed") }
        }
    }

    private func load(_ address: String, _ id: Int) {
        Task {
            guard let url = SleepRules.address(address), let (data, response) = try? await Web.session.data(for: URLRequest(url: url, timeoutInterval: 8), delegate: NoRedirects()) else {
                return settle(id, true, ["status": 0, "body": ""])
            }
            settle(id, true, ["status": (response as? HTTPURLResponse)?.statusCode ?? 0, "body": String(decoding: data.prefix(Self.longestPage), as: UTF8.self)])
        }
    }

    private func wait(_ milliseconds: Double, _ id: Int) {
        Task {
            try? await Task.sleep(for: .milliseconds(Int(min(max(milliseconds, 0), 120_000))))
            settle(id, true, nil)
        }
    }

    private func settle(_ id: Int, _ isGood: Bool, _ value: Any?) {
        let json = value.flatMap { try? JSONSerialization.data(withJSONObject: $0, options: .fragmentsAllowed) }.map { String(decoding: $0, as: UTF8.self) } ?? ""
        _ = context?.objectForKeyedSubscript("reaperWorld")?.invokeMethod("settle", withArguments: [id, isGood, json])
    }
}
