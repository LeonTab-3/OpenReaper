/// What Reaper says after an instant command, in the language the command was given in.
public struct Phrases {
    public enum Language { case english, german }
    public let language: Language

    public init(language: Language) { self.language = language }
    public init(code: String?) { self.init(language: code == "de" ? .german : .english) }

    public func say(_ english: String, _ german: String) -> String { language == .german ? german : english }

    public func clock(_ hour: Int, _ minute: Int) -> String {
        let minutes = minute < 10 ? "0\(minute)" : "\(minute)"
        if language == .german { return "\(hour):\(minutes) Uhr" }
        return "\(hour % 12 == 0 ? 12 : hour % 12):\(minutes) \(hour < 12 ? "AM" : "PM")"
    }

    public func span(_ seconds: Int) -> String {
        let units = language == .german
            ? [("Stunde", "Stunden"), ("Minute", "Minuten"), ("Sekunde", "Sekunden")]
            : [("hour", "hours"), ("minute", "minutes"), ("second", "seconds")]
        return zip([seconds / 3600, seconds / 60 % 60, seconds % 60], units)
            .filter { $0.0 > 0 }
            .map { "\($0.0) \($0.0 == 1 ? $0.1.0 : $0.1.1)" }
            .joined(separator: " ")
    }
}
