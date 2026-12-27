/// One voice of the phone, without Apple's types, so a plain test can check the choice.
public struct VoiceInfo {
    public enum Gender { case male, female, unknown }
    public let id: String
    public let language: String
    public let gender: Gender
    public let quality: Int

    public init(id: String, language: String, gender: Gender, quality: Int) {
        (self.id, self.language, self.gender, self.quality) = (id, language, gender, quality)
    }
}

public enum VoiceRules {
    /// Robot and joke voices, which iOS lists among the real ones.
    private static func isNovelty(_ id: String) -> Bool { id.contains("eloquence") || id.contains("speech.synthesis.voice") }

    /// The best voice of that language and sex: the same country first, then quality.
    public static func pick(_ voices: [VoiceInfo], language: String, male: Bool) -> VoiceInfo? {
        let tongue = language.prefix(2)
        return voices
            .filter { $0.language.prefix(2) == tongue && $0.gender == (male ? .male : .female) && !isNovelty($0.id) }
            .max { rank($0, language) < rank($1, language) }
    }
    private static func rank(_ v: VoiceInfo, _ language: String) -> Int { (v.language == language ? 100 : 0) + v.quality }

    /// Apple's scale runs from 0 to 1 with 0.5 as normal, and gets fast quickly above that.
    public static func rate(_ speed: Double) -> Float {
        guard speed.isFinite else { return 0.5 }
        let s = min(max(speed, 0.5), 2)
        return Float(s <= 1 ? 0.5 * s : 0.5 + (s - 1) * 0.2)
    }
}
