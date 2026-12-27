import Foundation

/// The names of the WhatsApp shortcuts you make for one person.
public enum DirectName {
    public static func clean(_ name: String) -> String? {
        let words = name.split(whereSeparator: \.isWhitespace).joined(separator: " ")
        return (1...40).contains(words.count) && words.allSatisfy({ $0.isLetter || " '’.-".contains($0) }) ? words : nil
    }

    public static func shortcut(for name: String, isCall: Bool) -> String { isCall ? "WhatsApp Anruf \(name)" : "WhatsApp \(name)" }
}
