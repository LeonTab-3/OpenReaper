import Foundation

/// An alarm, timer or reminder that will still ring.
public struct Pending: Codable, Equatable, Sendable {
    public enum Kind: String, Codable, Sendable { case alarm, timer, reminder }

    public let id: String
    public let kind: Kind
    public let at: Date
    public let text: String
    /// Rings again on these days, 1 is Sunday. Empty: once.
    public let days: [Int]

    public init(id: String, kind: Kind, at: Date, text: String, days: [Int] = []) {
        self.id = id
        self.kind = kind
        self.at = at
        self.text = text
        self.days = days
    }

    func isStillDue(_ now: Date) -> Bool { !days.isEmpty || at > now }
}

public enum PendingRules {
    public enum Choice: Equatable {
        case nothing
        case these([Pending])
        /// Several fit and you named none: ask, delete nothing.
        case which([Pending])
    }

    public static func due(_ all: [Pending], _ kind: Pending.Kind, now: Date = Date()) -> [Pending] {
        all.filter { $0.kind == kind && $0.isStillDue(now) }.sorted { $0.at < $1.at }
    }

    /// Which ones "delete the alarm (at seven)" means.
    public static func choose(_ all: [Pending], _ kind: Pending.Kind, everything: Bool, except: Bool = false, hour: Int?, minute: Int?, text: String, now: Date = Date(), calendar: Calendar = .current) -> Choice {
        let fitting = due(all, kind, now: now).filter { one in
            let clock = calendar.dateComponents([.hour, .minute], from: one.at)
            let isThen = hour == nil || (clock.hour == hour && clock.minute == minute ?? 0)
            return isThen != except && (text.isEmpty || one.text.localizedCaseInsensitiveContains(text))
        }
        if fitting.isEmpty { return .nothing }
        return everything || hour != nil || fitting.count == 1 ? .these(fitting) : .which(fitting)
    }
}

extension Phrases {
    /// "Montag, 28. Dezember um 15:00 Uhr".
    public func day(_ date: Date) -> String {
        let writer = DateFormatter()
        writer.locale = Locale(identifier: say("en_US", "de_DE"))
        writer.setLocalizedDateFormatFromTemplate("EEEEdMMMM")
        let t = Calendar.current.dateComponents([.hour, .minute], from: date)
        return writer.string(from: date) + say(" at ", " um ") + clock(t.hour ?? 0, t.minute ?? 0)
    }

    /// "7:00 Uhr, jeden Tag", "noch 4 Minuten", "Montag, 28. Dezember um 15:00 Uhr: Zahnarzt".
    public func pending(_ one: Pending, now: Date = Date(), calendar: Calendar = .current) -> String {
        if one.kind == .timer { return say("\(span(max(1, Int(one.at.timeIntervalSince(now)))) ) left", "noch \(span(max(1, Int(one.at.timeIntervalSince(now)))))") }
        let clock = calendar.dateComponents([.hour, .minute], from: one.at)
        let time = self.clock(clock.hour ?? 0, clock.minute ?? 0)
        let what = one.text.isEmpty ? "" : ": \(one.text)"
        if !one.days.isEmpty { return "\(time), \(repeating(one.days))\(what)" }
        let isSoon = one.at.timeIntervalSince(now) < 86_400
        return (isSoon ? time : day(one.at)) + what
    }

    public func repeating(_ days: [Int]) -> String {
        switch Set(days) {
        case Set(1...7): return say("every day", "jeden Tag")
        case Set(2...6): return say("on weekdays", "werktags")
        case [1, 7]: return say("at weekends", "am Wochenende")
        default:
            let names = language == .german
                ? ["sonntags", "montags", "dienstags", "mittwochs", "donnerstags", "freitags", "samstags"]
                : ["on Sundays", "on Mondays", "on Tuesdays", "on Wednesdays", "on Thursdays", "on Fridays", "on Saturdays"]
            return days.sorted().compactMap { names.indices.contains($0 - 1) ? names[$0 - 1] : nil }.joined(separator: say(" and ", " und "))
        }
    }
}
