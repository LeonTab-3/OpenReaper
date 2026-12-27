import Foundation

/// The days you can ask about ("Was steht heute an?"). Past entries of today are left out.
public enum AgendaDay: String {
    case today, tomorrow, week

    public func range(from now: Date, calendar: Calendar) -> DateInterval {
        let today = calendar.startOfDay(for: now)
        func day(_ offset: Int) -> Date { calendar.date(byAdding: .day, value: offset, to: today) ?? now }
        switch self {
        case .today: return DateInterval(start: now, end: max(now, day(1)))
        case .tomorrow: return DateInterval(start: day(1), end: day(2))
        case .week: return DateInterval(start: now, end: max(now, day(7)))
        }
    }
}

/// One event or reminder, as the AI gets it: when and what, never notes, guests or places.
public struct AgendaEntry {
    private static let mostLines = 20
    private static let longestTitle = 90

    let title: String
    let start: Date
    let allDay: Bool

    public init(title: String, start: Date, allDay: Bool) {
        self.title = title
        self.start = start
        self.allDay = allDay
    }

    public static func lines(_ entries: [AgendaEntry], day: AgendaDay, calendar: Calendar) -> [String] {
        entries.sorted { $0.start < $1.start }.compactMap { $0.line(withDate: day == .week, calendar: calendar) }.prefix(mostLines).map { $0 }
    }

    private func line(withDate: Bool, calendar: Calendar) -> String? {
        let words = title.split(whereSeparator: \.isWhitespace).joined(separator: " ").prefix(Self.longestTitle)
        guard !words.isEmpty else { return nil }
        let t = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: start)
        let date = String(format: "%04d-%02d-%02d ", t.year ?? 0, t.month ?? 0, t.day ?? 0)
        let time = allDay ? "all day" : String(format: "%02d:%02d", t.hour ?? 0, t.minute ?? 0)
        return "\(withDate ? date : "")\(time): \(words)"
    }
}

public enum SharedFile {
    /// The name if it is a plain text or web file name, or nil: the page must not choose a path.
    public static func name(_ asked: String) -> String? {
        let parts = asked.split(separator: ".", omittingEmptySubsequences: false)
        guard asked.count <= 60, parts.count == 2, ["txt", "html"].contains(parts[1]), !parts[0].isEmpty,
              parts[0].unicodeScalars.allSatisfy({ $0.isASCII && (CharacterSet.alphanumerics.contains($0) || $0 == "-") }) else { return nil }
        return asked
    }
}
