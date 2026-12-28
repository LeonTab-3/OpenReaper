import Foundation

/// What the page-less copy of Reaper's mind (web/asleep.js) may load by itself, and what it tells afterwards.
public enum SleepRules {
    /// Its answers' channels start here, so App/Bridge.swift knows whose they are.
    public static let firstChannel: UInt32 = 1_000_000
    private static let hosts: Set<String> = ["api.open-meteo.com", "geocoding-api.open-meteo.com", "de.wikipedia.org", "en.wikipedia.org"]

    /// Whether the last thing he said was a question to you.
    public static func asks(_ said: String) -> Bool {
        said.trimmingCharacters(in: CharacterSet(charactersIn: " \n“”\"")).hasSuffix("?")
    }

    /// The weather and Wikipedia, as the page does. Nil for every other address.
    public static func address(_ text: String) -> URL? {
        guard let url = URL(string: text), url.scheme == "https", let host = url.host, hosts.contains(host), url.user == nil, url.port == nil else { return nil }
        return url
    }

    public struct Reply: Decodable, Equatable, Sendable {
        /// Empty when it couldn't answer.
        public var said: String?
        /// Only the page can do it.
        public var front: Bool?
        public var patch: Patch?
        public struct Patch: Decodable, Equatable, Sendable { public var autoListen: Bool? }

        /// "Hör auf zuzuhören"
        public var wantsRest: Bool { patch?.autoListen == false }
    }

    /// Nil when it is no answer at all: then App/StandIn.swift helps itself.
    public static func reply(_ json: String) -> Reply? {
        guard let reply = try? JSONDecoder().decode(Reply.self, from: Data(json.utf8)), reply.said != nil || reply.front == true else { return nil }
        return reply
    }
}
