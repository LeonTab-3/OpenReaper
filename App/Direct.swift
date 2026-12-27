import Foundation
import ReaperCore

/// People you made a WhatsApp shortcut for. WhatsApp lets nobody else send or ring without a tap, but its own actions in the Shortcuts app do.
@MainActor
enum Direct {
    enum Kind: String { case message, call }
    private struct Add: Decodable {
        let name: String
        let kind: String
    }
    private static let key = "whatsapp.direct"

    /// "message|Max Müller" → "Max": the contact, and what you call the shortcut.
    private static var known: [String: String] { UserDefaults.standard.dictionary(forKey: key) as? [String: String] ?? [:] }

    static func shortcut(for person: String, _ kind: Kind) -> String? {
        known["\(kind.rawValue)|\(person)"].map { DirectName.shortcut(for: $0, isCall: kind == .call) }
    }

    static func act(_ command: String, _ args: Data) async throws -> [String: Any]? {
        switch command {
        case "directlist":
            return ["people": known.map { ["id": $0.key, "shortcut": DirectName.shortcut(for: $0.value, isCall: $0.key.hasPrefix(Kind.call.rawValue))] }.sorted { $0["shortcut"] ?? "" < $1["shortcut"] ?? "" }]
        case "directadd":
            let a = try JSONDecoder().decode(Add.self, from: args)
            guard let kind = Kind(rawValue: a.kind), let name = DirectName.clean(a.name) else { throw Refusal("Bad name") }
            guard case .one(let person, _, _) = await AddressBook.find(name) else { return ["found": false] }
            UserDefaults.standard.set(known.merging(["\(kind.rawValue)|\(person)": name]) { $1 }, forKey: key)
            return ["found": true]
        case "directdelete":
            let a = try JSONDecoder().decode([String: String].self, from: args)
            UserDefaults.standard.set(known.filter { $0.key != a["id"] }, forKey: key)
            return nil
        default: throw Refusal("Unknown command")
        }
    }
}
