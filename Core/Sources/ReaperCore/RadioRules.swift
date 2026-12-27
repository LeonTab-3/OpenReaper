import Foundation

/// Internet radio: how to ask the open station directory, and which of its answers to play.
public enum RadioRules {
    public struct Station: Codable, Equatable, Sendable {
        public let name: String
        public let url: URL
    }

    private struct Entry: Decodable {
        let name: String?
        let url_resolved: String?
        let codec: String?
        let hls: Int?
    }

    public static let usual = "1LIVE" // until you name one
    private static let most = 4
    private static let longestName = 60
    /// What the iPhone's player can't play.
    private static let unplayable = ["OGG", "OPUS", "FLAC", "WMA"]
    private static let digits = ["eins": "1", "zwei": "2", "drei": "3", "vier": "4", "fünf": "5"]

    /// "eins live" is "1live" and "swr 3" is "swr3" in the directory. The likeliest spelling comes first.
    public static func spellings(of said: String) -> [String] {
        let name = said.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard !name.isEmpty else { return [] }
        let words = name.split(separator: " ").map { digits[String($0)] ?? String($0) }
        let spaced = words.joined(separator: " ")
        let tight = spaced.replacingOccurrences(of: "(?<=\\d) (?=\\p{L})|(?<=\\p{L}) (?=\\d)", with: "", options: .regularExpression)
        return [tight, spaced, name].reduce(into: []) { if !$0.contains($1) { $0.append($1) } }
    }

    public static func search(_ name: String, at host: String) -> URL? {
        var page = URLComponents()
        page.scheme = "https"
        page.host = host
        page.path = "/json/stations/search"
        page.queryItems = [
            URLQueryItem(name: "name", value: name), URLQueryItem(name: "hidebroken", value: "true"), URLQueryItem(name: "is_https", value: "true"),
            URLQueryItem(name: "order", value: "clickcount"), URLQueryItem(name: "reverse", value: "true"), URLQueryItem(name: "limit", value: "50"),
        ]
        return page.url
    }

    /// The best few: the very name first, then what most people listen to.
    public static func stations(in answer: Data, called name: String) -> [Station] {
        guard let entries = try? JSONDecoder().decode([Entry].self, from: answer) else { return [] }
        let good = entries.compactMap { entry -> Station? in
            guard let title = entry.name?.trimmingCharacters(in: .whitespacesAndNewlines), !title.isEmpty,
                  let url = entry.url_resolved.flatMap(URL.init(string:)), url.scheme == "https", url.host != nil,
                  !unplayable.contains(where: (entry.codec ?? "").uppercased().contains) else { return nil }
            return Station(name: String(title.prefix(longestName)), url: url)
        }
        let wanted = plain(name)
        let sorted = good.filter { plain($0.name) == wanted } + good.filter { plain($0.name) != wanted }
        return Array(sorted.prefix(most))
    }

    private static func plain(_ text: String) -> String { text.lowercased().filter { $0.isLetter || $0.isNumber } }
}
