import Foundation

/// Tells speech from a quiet room by its loudness, so the recognizer only runs when somebody talks.
public struct SpeechGate: Sendable {
    private static let over: Float = 2.1 // so many times louder than the room
    private static let quietest: Float = 0.003
    private static let needed = 0.1 // seconds of it: a click is no word

    private var room: Float = 0.01
    private var loud = 0.0
    public init() {}

    /// `level`: how loud these `seconds` were (root mean square). True once somebody starts to talk.
    public mutating func opens(level: Float, seconds: Double) -> Bool {
        guard level.isFinite, seconds > 0 else { return false }
        let isLoud = level > max(room * Self.over, Self.quietest)
        // The room gets louder slowly and quieter fast: talking is not mistaken for the room.
        let pace = Float(min(1, seconds * (level > room ? 0.15 : 3)))
        room += (level - room) * pace
        loud = isLoud ? loud + seconds : max(0, loud - seconds)
        guard loud >= Self.needed else { return false }
        loud = 0
        return true
    }
}

public enum WakeRules {
    /// How long Reaper follows a talk that isn't meant for it, like the TV, before it listens anew.
    public static let patience: Duration = .seconds(9)

    /// Also how Apple's recognizer writes the names when it mishears them. The page knows the names too (frontend/src/lib/names.ts).
    private static let names = "\\b(reapers?|riepers?|ripers?|rippers?|reepers?|repers?|riepa|ripa|rieba|rieber|reaber|riaper|griper|ultron|ultran|altron|jarvis|javis|jarwis|järvis|jervis|dschawis|dschavis|dscharwis|tscharwis|tschavis)\\b"
    /// "Hey Rieger": right behind a hello, a word one letter away from the name is the name.
    private static let greeted = "^\\W*(?:hey|hei|hi|hallo|ok|okay)[\\s,]+(\\p{L}+)"
    private static let spelled = ["reaper", "rieper", "jarvis"]
    private static let fewestWords = 2

    /// The sentence from the name on, or nil when nobody called Reaper. "Wie spät ist es, Reaper?" comes back with the name in front.
    public static func called(_ heard: String) -> String? {
        guard let name = heard.range(of: names, options: [.regularExpression, .caseInsensitive]) else { return almost(heard) }
        let after = heard[name.upperBound...]
        let before = heard[..<name.lowerBound].trimmingCharacters(in: CharacterSet(charactersIn: " ,"))
        guard after.rangeOfCharacter(from: .alphanumerics) == nil, before.split(separator: " ").count >= fewestWords else { return String(heard[name.lowerBound...]) }
        return "\(heard[name]), \(before)\(after.trimmingCharacters(in: .whitespaces))"
    }

    /// The recognizer has several guesses. One with the name in it counts, even when it isn't the likeliest.
    public static func best(of guesses: [String]) -> String { guesses.first { called($0) != nil } ?? guesses.first ?? "" }

    private static func almost(_ heard: String) -> String? {
        guard let hello = try? NSRegularExpression(pattern: greeted, options: .caseInsensitive),
              let found = hello.firstMatch(in: heard, range: NSRange(heard.startIndex..., in: heard)), let word = Range(found.range(at: 1), in: heard),
              spelled.contains(where: { distance($0, heard[word].lowercased()) <= 1 }) else { return nil }
        return "Reaper\(heard[word.upperBound...])"
    }

    /// How many letters differ.
    private static func distance(_ a: String, _ b: String) -> Int {
        let a = Array(a), b = Array(b)
        var row = Array(0...b.count)
        for i in a.indices {
            var corner = row[0]
            row[0] = i + 1
            for j in b.indices {
                let next = min(row[j] + 1, row[j + 1] + 1, corner + (a[i] == b[j] ? 0 : 1))
                corner = row[j + 1]
                row[j + 1] = next
            }
        }
        return row[b.count]
    }
}
