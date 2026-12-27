import UIKit
import ReaperCore

/// Starts shortcuts you made yourself. They may do what Apple gives no app: WiFi, Bluetooth, airplane mode.
@MainActor
final class Shortcuts {
    private static let patience: Duration = .seconds(45)
    private static var waiting: (ticket: String, done: CheckedContinuation<Door.Outcome?, Never>)?

    /// iOS opened Reaper by its address.
    static func open(_ url: URL) {
        switch Door(url) {
        case .listen: Calls.make("")
        case let .shortcut(outcome, ticket) where ticket == waiting?.ticket: finish(outcome)
        default: break
        }
    }

    func run(_ text: String, isSwitch: Bool, _ p: Phrases) async -> String? {
        guard isSwitch else {
            switch await Self.start(text) {
            case .done: return p.say("Done: \(text).", "Erledigt: \(text).")
            case .cancel: return p.say("Stopped.", "Abgebrochen.")
            case .error: return p.say("The shortcut \(text) didn't work. Is that its exact name?", "Der Kurzbefehl \(text) ging nicht. Heißt er genau so?")
            case nil: return nil
            }
        }
        let names = text.components(separatedBy: ", ")
        if Hands.isReady, let order = HandOrder.switches(names, code: Hands.code), await Hands.use(order) == .done { return "\(text)." }
        // Without Reaper's own shortcut: one you made yourself, named like the switch.
        for name in names {
            guard await Self.start(name) == .done else {
                return p.say("For that I need my shortcut. Settings, Reaper everywhere, shows how to get it.",
                             "Dafür brauche ich einmal meinen Kurzbefehl. Den holst du in meinen Einstellungen unter „Reaper überall“.")
            }
        }
        return "\(text)."
    }

    static func start(_ name: String, input: String? = nil) async -> Door.Outcome? {
        finish(nil) // one at a time
        let ticket = UUID().uuidString
        guard let url = ShortcutLink.run(name, input: input, ticket: ticket) else { return nil }
        return await withCheckedContinuation { done in
            waiting = (ticket, done)
            Task {
                if await !UIApplication.shared.open(url) { finish(.error, of: ticket) }
                try? await Task.sleep(for: patience)
                finish(nil, of: ticket)
            }
        }
    }

    private static func finish(_ outcome: Door.Outcome?, of ticket: String? = nil) {
        guard let now = waiting, ticket == nil || ticket == now.ticket else { return }
        waiting = nil
        now.done.resume(returning: outcome)
    }
}
