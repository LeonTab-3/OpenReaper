import Foundation

/// What Reaper's own German voice is given to read.
public enum VoiceScript {
    private static let shortest = 12 // "z. B." is no sentence of its own
    private static let signs = ["€": " Euro", "%": " Prozent", "&": " und "]
    private static let unspoken = CharacterSet(charactersIn: "*_#`~|<>[]{}\\^")

    /// Reaper's own voice is a man who speaks German. Everything else uses the iPhone's voices.
    public static func speaks(language: String, male: Bool) -> Bool {
        male && language.lowercased().hasPrefix("de")
    }

    /// The German voice reads letter by letter: this is how it says the names right.
    private static let spoken = [("LeonTabasco", "Leon Tabasco"), ("OpenReaper", "Open Rieper"), ("Reaper", "Rieper")]

    /// Without signs and pictures nobody says out loud.
    public static func german(_ text: String) -> String {
        let named = spoken.reduce(SpokenGerman.said(text)) { $0.replacingOccurrences(of: $1.0, with: $1.1) }
        let words = signs.reduce(named) { $0.replacingOccurrences(of: $1.key, with: $1.value) }
        return String(String.UnicodeScalarView(words.unicodeScalars.filter { !unspoken.contains($0) && !isPicture($0) }))
            .replacingOccurrences(of: "\\s+", with: " ", options: .regularExpression)
            .trimmingCharacters(in: .whitespacesAndNewlines)
    }

    /// One after the other, so the first is heard while the next is still being made.
    public static func sentences(_ text: String) -> [String] {
        let marked = german(text).replacingOccurrences(of: "(?<=[.!?…:]) ", with: "\n", options: .regularExpression)
        let whole = marked.components(separatedBy: "\n").reduce(into: [String]()) { list, part in
            if let last = list.last, last.count < shortest { list[list.count - 1] = "\(last) \(part)" } else { list.append(part) }
        }
        return whole.filter { $0.rangeOfCharacter(from: .alphanumerics) != nil }
    }

    private static func isPicture(_ scalar: Unicode.Scalar) -> Bool {
        scalar.properties.isEmojiPresentation || (0x2600...0x27BF).contains(scalar.value) || (0xFE00...0xFE0F).contains(scalar.value) || scalar.value == 0x200D
    }
}
