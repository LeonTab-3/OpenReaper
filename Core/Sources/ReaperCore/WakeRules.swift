import Foundation

/// Tells speech from a quiet room by its loudness, so the recognizer only runs when somebody talks.
public struct SpeechGate: Sendable {
    private static let over: Float = 2.6 // so many times louder than the room
    private static let quietest: Float = 0.004
    private static let needed = 0.12 // seconds of it: a click is no word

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
    private static let names = "\\b(reapers?|riepers?|ripers?|rippers?|reepers?|repers?|riepa|ripa|ultron|ultran|altron|jarvis|javis|dschawis|dscharwis|tscharwis)\\b"

    /// The sentence from the name on, or nil when nobody called Reaper.
    public static func called(_ heard: String) -> String? {
        guard let name = heard.range(of: names, options: [.regularExpression, .caseInsensitive]) else { return nil }
        return String(heard[name.lowerBound...])
    }
}
