import Foundation

/// How a talk is written down for the AI on the phone, with the marks it learned.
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

    /// How a model marks who talks. Each family learned its own way.
    public enum Style: Equatable, Sendable {
        case gemma4, gemma, chat, chatThinking, llama, mistral

        /// Read from the template inside the model's file. Nil: a family Reaper doesn't know.
        public static func of(template: String) -> Style? {
            if template.contains("<|turn>") { return .gemma4 }
            if template.contains("<start_of_turn>") { return .gemma }
            if template.contains("<|im_start|>") { return template.contains("</think>") ? .chatThinking : .chat }
            if template.contains("<|start_header_id|>") { return .llama }
            return template.contains("[INST]") ? .mistral : nil
        }
    }

    public static func opening(_ opening: Opening, _ style: Style = .gemma4) -> [Piece] {
        let examples = opening.examples.flatMap { turn($0, style) }
        switch style {
        // These know no rules of their own: they come as the first thing you say.
        case .gemma, .mistral: return turn(.init(isReaper: false, text: opening.rules), style) + turn(.init(isReaper: true, text: "Okay."), style) + examples
        default: return said("system", opening.rules, style) + examples
        }
    }

    public static func turn(_ turn: Turn, _ style: Style = .gemma4) -> [Piece] {
        let you = style == .gemma4 || style == .gemma ? "model" : "assistant"
        return said(turn.isReaper ? you : "user", turn.text, style)
    }

    /// Where Reaper starts to talk. `begun`: what it already said before it was cut off.
    public static func answer(_ style: Style = .gemma4, begun: String = "") -> [Piece] {
        let start: [Piece]
        switch style {
        case .gemma4: start = [Piece("<|turn>model\n", isMark: true)]
        case .gemma: start = [Piece("<start_of_turn>model\n", isMark: true)]
        case .chat: start = [Piece("<|im_start|>assistant\n", isMark: true)]
        case .chatThinking: start = [Piece("<|im_start|>assistant\n<think>\n\n</think>\n\n", isMark: true)] // it answers at once instead of thinking aloud
        case .llama: start = [Piece("<|start_header_id|>assistant<|end_header_id|>\n\n", isMark: true)]
        case .mistral: start = []
        }
        return start + (begun.isEmpty ? [] : [Piece(begun)])
    }

    private static func said(_ who: String, _ text: String, _ style: Style) -> [Piece] {
        let words = Piece(text.trimmingCharacters(in: .whitespacesAndNewlines))
        switch style {
        case .gemma4: return [Piece("<|turn>\(who)\n", isMark: true), words, Piece("<turn|>\n", isMark: true)]
        case .gemma: return [Piece("<start_of_turn>\(who)\n", isMark: true), words, Piece("<end_of_turn>\n", isMark: true)]
        case .chat, .chatThinking: return [Piece("<|im_start|>\(who)\n", isMark: true), words, Piece("<|im_end|>\n", isMark: true)]
        case .llama: return [Piece("<|start_header_id|>\(who)<|end_header_id|>\n\n", isMark: true), words, Piece("<|eot_id|>", isMark: true)]
        case .mistral: return who == "user" ? [Piece("[INST] ", isMark: true), words, Piece(" [/INST]", isMark: true)] : [words, Piece("</s>", isMark: true)]
        }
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
