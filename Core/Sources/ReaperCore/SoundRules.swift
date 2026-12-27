import Foundation

/// Whether a sentence was really heard. iOS ends a sound early when the microphone or headphones change, and reports it as played.
public enum SoundRules {
    public static let mostTries = 3
    private static let slack = 0.35 // seconds: iOS reports the end a little early
    private static let starts = 0.4 // seconds the speaker takes to wake up after a change

    public static func isCut(after elapsed: Double, of seconds: Double) -> Bool { elapsed < seconds - slack }

    /// Where to go on: from the start when hardly anything came out, else a moment before the cut.
    public static func resume(after elapsed: Double, sampleRate: Double) -> Int { max(0, Int(((elapsed - starts) * sampleRate).rounded())) }

    /// Seconds after which a sentence of the phone's own voice counts as over, even if iOS never says so.
    public static func longest(_ text: String) -> Double { 8 + Double(text.count) * 0.16 }
}
