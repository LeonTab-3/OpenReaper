import Foundation

/// Addresses for what Reaper opens in other apps. You always press the last button there yourself.
public enum OutLinks {
    private static let longest = 1500

    public enum Way: String { case car, walk, bike, transit
        /// What Apple Maps calls it.
        var flag: String { switch self { case .car: return "d"; case .walk: return "w"; case .bike: return "b"; case .transit: return "r" } }
    }

    /// The way to a place, in Apple Maps.
    public static func route(to place: String, by way: Way? = nil) -> URL? {
        with("https://maps.apple.com/", ["daddr": place].merging(way.map { ["dirflg": $0.flag] } ?? [:]) { $1 })
    }

    public static func spotify(_ what: String) -> URL? {
        escaped(what).flatMap { URL(string: "spotify:search:\($0)") }
    }

    /// "wikipedia.de" opens that page, anything else is searched for.
    public static func web(_ words: String) -> URL? {
        let text = words.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return nil }
        if text.range(of: "^(https?://)?([a-z0-9-]+\\.)+[a-z]{2,}(/\\S*)?$", options: [.regularExpression, .caseInsensitive]) != nil {
            return URL(string: text.lowercased().hasPrefix("http") ? text : "https://\(text)")
        }
        return with("https://duckduckgo.com/", ["q": text])
    }

    public enum Post: String { case whatsapp, sms, mail }

    /// A message with its words filled in. Who gets it, you choose there.
    public static func message(_ post: Post, _ text: String) -> URL? {
        guard !text.isEmpty else { return nil }
        switch post {
        case .whatsapp: return with("https://wa.me/", ["text": text])
        case .sms: return escaped(text).flatMap { URL(string: "sms:&body=\($0)") }
        case .mail: return escaped(text).flatMap { URL(string: "mailto:?body=\($0)") }
        }
    }

    /// The same to one person, by WhatsApp or SMS.
    public static func message(_ post: Post, _ text: String, to number: String, region: String) -> URL? {
        guard !text.isEmpty else { return nil }
        switch post {
        case .whatsapp: return PhoneNumber.international(number, region: region).flatMap { with("https://wa.me/\($0)", ["text": text]) }
        case .sms: return escaped(text).flatMap { URL(string: "sms:\(PhoneNumber.plain(number))&body=\($0)") }
        case .mail: return nil
        }
    }

    /// The chat in Telegram with your words in it.
    public static func telegram(_ text: String, to number: String, region: String) -> URL? {
        guard let whole = PhoneNumber.international(number, region: region) else { return nil }
        return with("tg://resolve", ["phone": whole, "text": text])
    }

    /// Apple's App Store, looking for an app. You press “Get” yourself.
    public static func store(_ app: String) -> URL? {
        with("itms-apps://search.itunes.apple.com/WebObjects/MZSearch.woa/wa/search", ["media": "software", "term": app])
    }

    /// Signal takes no words along.
    public static func signal(to number: String, region: String) -> URL? {
        PhoneNumber.international(number, region: region).flatMap { URL(string: "sgnl://signal.me/#p/+\($0)") }
    }

    /// A link to a place that every phone can open.
    public static func place(_ latitude: Double, _ longitude: Double) -> String { "https://maps.google.com/?q=\(point(latitude, longitude))" }
    public static func walk(to latitude: Double, _ longitude: Double) -> URL? { URL(string: "https://maps.apple.com/?daddr=\(point(latitude, longitude))&dirflg=w") }
    private static func point(_ latitude: Double, _ longitude: Double) -> String {
        String(format: "%.5f,%.5f", locale: Locale(identifier: "en_US_POSIX"), latitude, longitude)
    }

    private static func with(_ address: String, _ query: [String: String]) -> URL? {
        var parts = URLComponents(string: address)
        parts?.percentEncodedQueryItems = query.sorted { $0.key < $1.key }.map { URLQueryItem(name: $0.key, value: escaped($0.value)) }
        return query.values.allSatisfy({ !$0.isEmpty }) ? parts?.url : nil
    }

    private static func escaped(_ text: String) -> String? {
        String(text.prefix(longest)).addingPercentEncoding(withAllowedCharacters: .alphanumerics.union(CharacterSet(charactersIn: "-._~")).intersection(CharacterSet(charactersIn: "\u{20}"..."\u{7E}")))
    }
}

/// "2026-12-28T15:00" from the page: a moment on the phone's own clock.
public enum Moment {
    public static func parts(_ text: String) -> DateComponents? {
        let shape = "^(\\d{4})-(\\d{2})-(\\d{2})T(\\d{2}):(\\d{2})$"
        guard text.range(of: shape, options: .regularExpression) != nil else { return nil }
        let n = text.split(whereSeparator: { "-T:".contains($0) }).compactMap { Int($0) }
        let parts = DateComponents(year: n[0], month: n[1], day: n[2], hour: n[3], minute: n[4])
        return (1...12).contains(n[1]) && (1...31).contains(n[2]) && n[3] < 24 && n[4] < 60 ? parts : nil
    }
}
