import Foundation

/// iOS opens another app only by its link, so Reaper can open the ones listed here.
public struct AppLink {
    public let name: String
    public let url: URL
}

public enum AppLinks {
    private static let links: [(names: [String], link: String)] = [
        (["WhatsApp", "Whats"], "whatsapp://"), (["YouTube"], "youtube://"), (["Instagram"], "instagram://"), (["TikTok"], "snssdk1233://"),
        (["Facebook"], "fb://"), (["Messenger"], "fb-messenger://"), (["Telegram"], "tg://"), (["Signal"], "sgnl://"),
        (["Snapchat"], "snapchat://"), (["X", "Twitter"], "twitter://"), (["Discord"], "discord://"), (["Reddit"], "reddit://"),
        (["Spotify"], "spotify://"), (["Netflix"], "nflx://"), (["Prime Video"], "aiv://"), (["Disney Plus", "Disney+"], "disneyplus://"),
        (["Apple Music", "Musik", "Music"], "music://"), (["Podcasts"], "podcasts://"), (["Twitch"], "twitch://"),
        (["Karten", "Apple Maps", "Maps"], "maps://"), (["Google Maps"], "comgooglemaps://"), (["Waze"], "waze://"), (["Uber"], "uber://"),
        (["Gmail"], "googlegmail://"), (["Mail"], "message://"), (["Nachrichten", "Messages"], "sms://"), (["Kalender", "Calendar"], "calshow://"),
        (["Erinnerungen", "Reminders"], "x-apple-reminderkit://"), (["Notizen", "Notes"], "mobilenotes://"), (["Fotos", "Photos", "Galerie"], "photos-redirect://"),
        (["App Store"], "itms-apps://"), (["Kurzbefehle", "Shortcuts"], "shortcuts://"), (["Dateien", "Files"], "shareddocuments://"),
        (["Safari", "Browser"], "x-web-search://"), (["Chrome", "Google Chrome"], "googlechrome://"), (["FaceTime"], "facetime://"),
        (["ChatGPT"], "chatgpt://"), (["Claude"], "claude://"), (["Zoom"], "zoomus://"), (["LinkedIn"], "linkedin://"), (["Pinterest"], "pinterest://"),
        (["PayPal"], "paypal://"), (["Amazon"], "com.amazon.mobile.shopping://"), (["Uhr", "Clock"], "clock-alarm://"),
        (["Threads"], "barcelona://"), (["BeReal"], "bereal://"), (["SoundCloud"], "soundcloud://"), (["Shazam"], "shazam://"), (["Deezer"], "deezer://"),
        (["Roblox"], "roblox://"), (["Minecraft"], "minecraft://"), (["Steam"], "steam://"), (["Duolingo"], "duolingo://"), (["eBay"], "ebay://"),
        (["Google"], "google://"), (["Google Drive", "Drive"], "googledrive://"), (["Outlook"], "ms-outlook://"), (["Teams", "Microsoft Teams"], "msteams://"),
        (["Health"], "x-apple-health://"), (["Wallet"], "shoebox://"), (["Wo ist", "Find My"], "findmy://"), (["Kontakte", "Contacts"], "contacts://"),
        (["Kamera", "Camera"], "camera://"), (["Taschenrechner", "Rechner", "Calculator"], "calc://"), (["Sprachmemos", "Voice Memos"], "voicememos://"),
        (["Wetter", "Weather"], "weather://"), (["Aktien", "Stocks"], "stocks://"),
        (["Bücher", "Books"], "ibooks://"), (["Home"], "com.apple.home://"),
    ]

    public static func find(_ spoken: String) -> AppLink? {
        let want = plain(spoken)
        for (names, link) in links {
            if let name = names.first(where: { plain($0) == want }), let url = URL(string: link) { return AppLink(name: name == "Whats" ? names[0] : name, url: url) }
        }
        return nil
    }

    /// Speech recognition writes "Whats App", "Tik Tok", "die Instagram-App".
    private static func plain(_ name: String) -> String {
        var words = name.lowercased().split { $0.isWhitespace || $0 == "-" || $0 == "." || $0 == "!" }.map(String.init)
        if let first = words.first, ["die", "den", "das", "the"].contains(first), words.count > 1 { words.removeFirst() }
        if words.count > 1, words.first == "app", words != ["app", "store"] { words.removeFirst() }
        if words.count > 1, words.last == "app", words != ["whats", "app"] { words.removeLast() }
        return words.joined()
    }
}

public enum PhoneNumber {
    /// Digits only: codes with * and # can change how your phone forwards calls.
    public static func url(_ number: String) -> URL? {
        guard number.range(of: #"^\+?[0-9]{3,15}$"#, options: .regularExpression) != nil else { return nil }
        return URL(string: "tel:\(number)")
    }

    /// Digits, and the plus in front.
    static func plain(_ number: String) -> String {
        let digits = number.filter { $0.isASCII && $0.isNumber }
        return number.trimmingCharacters(in: .whitespaces).hasPrefix("+") ? "+\(digits)" : digits
    }

    private static let countries = ["DE": "49", "AT": "43", "CH": "41", "LI": "423", "LU": "352", "FR": "33", "NL": "31", "BE": "32", "GB": "44", "ES": "34", "PL": "48", "TR": "90"]

    /// "0170 1" as WhatsApp wants it: "491701". Nil when the country isn't clear.
    public static func international(_ number: String, region: String) -> String? {
        let digits = plain(number)
        if digits.hasPrefix("+") { return String(digits.dropFirst()) }
        if digits.hasPrefix("00") { return String(digits.dropFirst(2)) }
        guard digits.hasPrefix("0"), let country = countries[region] else { return nil }
        return country + digits.dropFirst()
    }
}
