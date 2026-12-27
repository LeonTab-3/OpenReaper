import Foundation

/// How a talk is written down for the AI on the phone, with the marks it learned (Gemma 4).
public enum ChatFormat {
    /// `isMark`: the AI's own signs. What people wrote never counts as one, whatever it looks like.
    public struct Piece: Equatable, Sendable {
        public let text: String
        public let isMark: Bool
        public init(_ text: String, isMark: Bool = false) {
            self.text = text
            self.isMark = isMark
        }
    }

    public struct Turn: Equatable, Sendable {
        public let isReaper: Bool
        public let text: String
        public init(isReaper: Bool, text: String) {
            self.isReaper = isReaper
            self.text = text
        }
    }

    /// What opens every talk, so the phone reads it only once: the rules, and a few lines that show how it is done.
    /// A small AI copies an example far more reliably than it follows a rule.
    public struct Opening: Equatable, Sendable {
        public let rules: String
        public let examples: [Turn]
        public init(rules: String, examples: [Turn] = []) {
            self.rules = rules
            self.examples = examples
        }
    }

    public static func opening(_ opening: Opening) -> [Piece] { said("system", opening.rules) + opening.examples.flatMap(turn) }

    public static func turn(_ turn: Turn) -> [Piece] { said(turn.isReaper ? "model" : "user", turn.text) }

    /// Where Reaper starts to talk. `begun`: what it already said before it was cut off.
    public static func answer(begun: String = "") -> [Piece] {
        [Piece("<|turn>model\n", isMark: true)] + (begun.isEmpty ? [] : [Piece(begun)])
    }

    private static func said(_ who: String, _ text: String) -> [Piece] {
        [Piece("<|turn>\(who)\n", isMark: true), Piece(text.trimmingCharacters(in: .whitespacesAndNewlines)), Piece("<turn|>\n", isMark: true)]
    }
}

/// A letter like "ü" may arrive in two halves: this gives only whole ones.
public struct WholeLetters: Sendable {
    private var bytes: [UInt8] = []
    public init() {}

    public mutating func add(_ more: [UInt8]) -> String {
        bytes += more
        let whole = bytes.count - Self.open(bytes)
        defer { bytes = Array(bytes.dropFirst(whole)) }
        return String(decoding: bytes.prefix(whole), as: UTF8.self)
    }

    /// How many bytes at the end belong to a letter that isn't complete.
    private static func open(_ bytes: [UInt8]) -> Int {
        for back in 1...3 where back <= bytes.count {
            let byte = bytes[bytes.count - back]
            if byte & 0b1100_0000 == 0b1000_0000 { continue } // the middle of a letter
            let length = byte >= 0b1111_0000 ? 4 : byte >= 0b1110_0000 ? 3 : byte >= 0b1100_0000 ? 2 : 1
            return length > back ? back : 0
        }
        return 0
    }
}
