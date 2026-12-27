import Foundation

/// Your AI key leaves the phone only for these services, over HTTPS, and only to their chat address.
public enum CloudRules {
    static let hosts: Set<String> = [
        "api.groq.com", "integrate.api.nvidia.com", "openrouter.ai", "generativelanguage.googleapis.com",
        "api.anthropic.com", "api.openai.com", "api.z.ai",
    ]

    public static func endpoint(_ address: String) -> URL? {
        guard let parts = URLComponents(string: address), parts.scheme == "https", let host = parts.host, hosts.contains(host),
              parts.user == nil, parts.password == nil, parts.port == nil, parts.path.hasSuffix("/chat/completions") else { return nil }
        return parts.url
    }
}

/// The pages the phone looks things up on. A web page can't send Reaper anywhere else.
public enum LookupRules {
    static let longestQuery = 200

    public static func url(kind: String, query: String, region: String?) -> URL? {
        let words = String(query.prefix(longestQuery)).addingPercentEncoding(withAllowedCharacters: .alphanumerics) ?? ""
        switch kind {
        case "web": return URL(string: "https://html.duckduckgo.com/html/?q=\(words)")
        case "news":
            let edition = newsEdition(region)
            return URL(string: query.isEmpty ? "https://news.google.com/rss?\(edition)" : "https://news.google.com/rss/search?q=\(words)&\(edition)")
        case "matches": return words.isEmpty ? nil : URL(string: "https://api.openligadb.de/getmatchesbyteam/\(words)/3/6")
        case "table": return fits(query, "^bl[123]/20\\d{2}$") ? URL(string: "https://api.openligadb.de/getbltable/\(query)") : nil
        case "rate":
            guard fits(query, "^[A-Z]{3}/[A-Z]{3}$") else { return nil }
            return URL(string: "https://api.frankfurter.dev/v1/latest?base=\(query.prefix(3))&symbols=\(query.suffix(3))")
        case "coin": return fits(query, "^[a-z]{3,20}$") ? URL(string: "https://api.coingecko.com/api/v3/simple/price?ids=\(query)&vs_currencies=eur&include_24hr_change=true") : nil
        default: return nil
        }
    }

    private static func fits(_ query: String, _ shape: String) -> Bool { query.range(of: shape, options: .regularExpression) == query.startIndex..<query.endIndex }

    private static func newsEdition(_ region: String?) -> String {
        switch region {
        case "DE", "AT", "CH": return "hl=de&gl=\(region!)&ceid=\(region!):de"
        case "IN": return "hl=en-IN&gl=IN&ceid=IN:en"
        default: return "hl=en-US&gl=US&ceid=US:en"
        }
    }
}

/// The pages Reaper may open in the browser, by the names the interface uses.
public enum KeyPages {
    static let pages = [
        "groq": "https://console.groq.com/keys",
        "openrouter": "https://openrouter.ai/settings/keys",
        "nvidia": "https://build.nvidia.com/settings/api-keys",
        "google": "https://aistudio.google.com/apikey",
        "claude": "https://platform.claude.com/settings/keys",
        "openai": "https://platform.openai.com/api-keys",
        "star": "https://github.com/LeonTab-3/OpenReaper",
        "problem": "https://github.com/LeonTab-3/OpenReaper/issues/new",
        "releases": "https://github.com/LeonTab-3/OpenReaper/releases",
        "privacy": "https://github.com/LeonTab-3/OpenReaper#datenschutz",
    ]
    public static func url(_ page: String) -> URL? { pages[page].flatMap(URL.init(string:)) }
}
