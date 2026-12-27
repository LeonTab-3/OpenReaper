import Foundation

/// The addresses that open Reaper: reaper://… Any app may call them, so they carry no words and no orders.
public enum Door: Equatable, Sendable {
    public enum Outcome: String, Sendable { case done, cancel, error }
    /// Opens Reaper, and it listens.
    case listen
    /// Apple's Shortcuts app is back from the shortcut with this ticket.
    case shortcut(Outcome, String)

    /// The second one is in shortcuts from before the new name.
    private static let schemes: Set<String> = ["reaper", "ultron"]

    public init?(_ url: URL) {
        guard Self.schemes.contains(url.scheme?.lowercased() ?? "") else { return nil }
        let path = url.pathComponents.filter { $0 != "/" }
        switch url.host?.lowercased() {
        case "listen": self = .listen
        case "shortcut":
            guard path.count == 2, let outcome = Outcome(rawValue: path[0]) else { return nil }
            self = .shortcut(outcome, path[1])
        default: return nil
        }
    }
}

public enum ShortcutLink {
    private static let longestName = 80

    /// Starts your shortcut and comes back: https://support.apple.com/guide/shortcuts/apdcd7f20a6f/
    public static func run(_ name: String, input: String? = nil, ticket: String) -> URL? {
        let name = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !name.isEmpty, let shortcut = plain(String(name.prefix(longestName))) else { return nil }
        let given = input.flatMap(plain).map { ["input=text", "text=\($0)"] } ?? []
        let back = [("x-success", Door.Outcome.done), ("x-cancel", .cancel), ("x-error", .error)].compactMap { key, outcome in
            plain("reaper://shortcut/\(outcome.rawValue)/\(ticket)").map { "\(key)=\($0)" }
        }
        return URL(string: "shortcuts://x-callback-url/run-shortcut?name=\(shortcut)&" + (given + back).joined(separator: "&"))
    }

    private static func plain(_ text: String) -> String? {
        text.addingPercentEncoding(withAllowedCharacters: .alphanumerics.union(CharacterSet(charactersIn: "-._~")))
    }
}
