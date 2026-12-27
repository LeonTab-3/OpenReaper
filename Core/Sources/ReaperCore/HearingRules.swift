#if canImport(CoreGraphics)
import CoreGraphics
#endif
import Foundation

/// What to do when Apple's speech recognizer stops with an error.
public enum HearingRules {
    public enum Next: Equatable { case done, retryOnline, failed(String) }

    private static let afterSentence: Duration = .milliseconds(550)
    private static let afterWords: Duration = .milliseconds(850)
    private static let afterHalf: Duration = .milliseconds(1500)
    /// Words nobody ends a sentence with: you are still thinking.
    private static let goesOn: Set<String> = [
        "und", "oder", "aber", "weil", "dass", "wenn", "der", "die", "das", "den", "dem", "ein", "eine", "einen", "einem", "einer",
        "mein", "meine", "meinen", "für", "mit", "von", "zu", "in", "im", "auf", "um", "äh", "ähm", "also", "and", "or", "the", "a", "to", "for", "with", "of",
    ]

    /// How long to wait for more once you stop talking. Short, so the answer comes at once.
    public static func pause(after heard: String) -> Duration {
        let words = heard.lowercased().split(whereSeparator: \.isWhitespace)
        guard let last = words.last else { return afterWords }
        if ".?!".contains(last.last ?? " ") { return afterSentence }
        return goesOn.contains(String(last)) || last.hasSuffix(",") ? afterHalf : afterWords
    }

    /// Apple's codes for "nobody said anything" and "cut off": just listen again.
    private static let harmless: Set<Int> = [203, 209, 216, 301, 1110]
    private static let dictationOff = 201

    public static func after(code: Int, heard: String, onDevice: Bool) -> Next {
        if !heard.isEmpty || harmless.contains(code) { return .done }
        if onDevice { return .retryOnline } // the phone's own speech files may not be downloaded yet
        if code == dictationOff { return .failed("Turn on Dictation in the Settings app, under General, Keyboard.") }
        return .failed("The speech recognizer stopped (\(code)).")
    }
}

public enum KeyboardRules {
    /// How much of the screen's bottom the keyboard covers. A floating or undocked iPad keyboard covers none of it.
    public static func room(keyboard: CGRect, in screen: CGRect) -> CGFloat {
        guard keyboard.maxY >= screen.maxY - 1, keyboard.width >= screen.width - 1 else { return 0 }
        return max(0, screen.maxY - keyboard.minY)
    }
}
