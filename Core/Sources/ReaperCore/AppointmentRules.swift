import Foundation

public enum AppointmentRules {
    /// Every word you said is in the title. No words: any title.
    public static func fits(_ title: String, _ said: String) -> Bool {
        said.split(whereSeparator: \.isWhitespace).allSatisfy { title.range(of: $0, options: [.caseInsensitive, .diacriticInsensitive]) != nil }
    }

    /// "time": the same day at another time. "day": another day at the same time. Else both are new.
    public static func moved(_ start: Date, to: DateComponents, keeping kind: String, calendar: Calendar) -> Date? {
        let now = calendar.dateComponents([.year, .month, .day, .hour, .minute], from: start)
        let (day, time) = (kind == "time" ? now : to, kind == "day" ? now : to)
        return calendar.date(from: DateComponents(year: day.year, month: day.month, day: day.day, hour: time.hour, minute: time.minute))
    }
}

/// A compass reading in words. 0 is north, 90 is east.
public enum Heading {
    private static func at(_ degrees: Double, of names: [String]) -> String {
        let turned = degrees.truncatingRemainder(dividingBy: 360)
        return names[Int(((turned < 0 ? turned + 360 : turned) / 45).rounded()) % names.count]
    }
    public static func german(_ degrees: Double) -> String { at(degrees, of: ["Norden", "Nordosten", "Osten", "Südosten", "Süden", "Südwesten", "Westen", "Nordwesten"]) }
    public static func english(_ degrees: Double) -> String { at(degrees, of: ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"]) }
    /// Where north is, seen from you.
    public static func north(from degrees: Double) -> String {
        at(-degrees, of: ["direkt vor dir", "vorne rechts", "rechts von dir", "hinten rechts", "hinter dir", "hinten links", "links von dir", "vorne links"])
    }
}
