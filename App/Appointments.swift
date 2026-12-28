import EventKit
import ReaperCore

/// Deletes or moves one appointment, and only after your yes.
@MainActor
enum Appointments {
    private struct Change {
        let event: EKEvent
        let start: Date? // nil: it goes
        let asked = Date()
    }
    private static let patience: TimeInterval = 60
    private static let daysAhead = 90
    private static let store = EKEventStore()
    private static var change: Change?

    static var isAsking: Bool { change != nil }
    static func forget() { change = nil }

    static func ask(_ r: InstantCommands.Request, _ title: String, _ p: Phrases) async -> String? {
        let isMove = r.action == "eventmove"
        guard await isAllowed() else { return p.say("Please allow Reaper your calendar in the Settings app.", "Bitte erlaube Reaper deinen Kalender in den Einstellungen.") }
        let found = find(title, on: isMove ? r.from : r.date)
        guard let event = found.first else { return p.say("I find no such appointment in the next \(daysAhead) days.", "So einen Termin finde ich in den nächsten \(daysAhead) Tagen nicht.") }
        if title.isEmpty, found.count > 1 {
            let names = found.prefix(4).map { named($0, p) }.joined(separator: "; ")
            return p.say("There are several: \(names). Tell me its name.", "Da sind mehrere: \(names). Sag mir, wie er heißt.")
        }
        guard isMove else {
            change = Change(event: event, start: nil)
            return p.say("Delete \(named(event, p))?", "\(named(event, p)) löschen?")
        }
        guard let to = r.date.flatMap(Moment.parts), let start = AppointmentRules.moved(event.startDate, to: to, keeping: r.kind ?? "", calendar: .current) else { return nil }
        guard start > Date() else { return p.say("That would be in the past.", "Das wäre schon vorbei.") }
        change = Change(event: event, start: start)
        return p.say("Move \(named(event, p)) to \(p.day(start))?", "\(named(event, p)) verschieben auf \(p.day(start))?")
    }

    /// "Wann habe ich Zahnarzt?" Also from calendars that can only be read.
    static func when(_ title: String, _ p: Phrases) async -> String? {
        guard !title.isEmpty else { return nil }
        guard await isAllowed() else { return p.say("Please allow Reaper your calendar in the Settings app.", "Bitte erlaube Reaper deinen Kalender in den Einstellungen.") }
        guard let event = find(title, on: nil, mustChange: false).first else {
            return p.say("Nothing like that is in your calendar for the next \(daysAhead) days.", "Davon steht in den nächsten \(daysAhead) Tagen nichts in deinem Kalender.")
        }
        let calendar = Calendar.current
        let days = calendar.dateComponents([.day], from: calendar.startOfDay(for: Date()), to: calendar.startOfDay(for: event.startDate)).day ?? 0
        let left = days > 1 ? p.say(" That is in \(days) days.", " Das ist in \(days) Tagen.") : ""
        return "\(named(event, p)).\(left)"
    }

    static func answer(yes: Bool, _ p: Phrases) -> String? {
        defer { change = nil }
        guard let change, Date().timeIntervalSince(change.asked) < patience else { return nil }
        guard yes else { return p.say("Then it stays.", "Okay, bleibt wie es ist.") }
        do {
            guard let start = change.start else {
                try store.remove(change.event, span: .thisEvent)
                return p.say("Deleted.", "Gelöscht.")
            }
            let length = change.event.endDate.timeIntervalSince(change.event.startDate)
            change.event.startDate = start
            change.event.endDate = start.addingTimeInterval(length)
            try store.save(change.event, span: .thisEvent)
            return p.say("Moved to \(p.day(start)).", "Verschoben auf \(p.day(start)).")
        } catch { return p.say("The calendar didn't take it.", "Der Kalender hat es nicht angenommen.") }
    }

    /// The next ones that fit, and that may be changed. `when`: a day, or a day and a time.
    private static func find(_ title: String, on when: String?, mustChange: Bool = true) -> [EKEvent] {
        let now = Date()
        var range = DateInterval(start: now, duration: TimeInterval(daysAhead) * 86_400)
        if let when {
            guard let day = AgendaDate.range(String(when.prefix(10)), calendar: .current) else { return [] }
            range = day
        }
        let time = when.flatMap(Moment.parts)
        return store.events(matching: store.predicateForEvents(withStart: range.start, end: range.end, calendars: nil))
            .filter { event in
                let clock = Calendar.current.dateComponents([.hour, .minute], from: event.startDate)
                let isThen = time.map { !event.isAllDay && $0.hour == clock.hour && $0.minute == clock.minute } ?? true
                return (event.calendar.allowsContentModifications || !mustChange) && isThen && AppointmentRules.fits(event.title ?? "", title)
            }
            .sorted { $0.startDate < $1.startDate }
    }

    private static func named(_ event: EKEvent, _ p: Phrases) -> String { "\((event.title ?? "").prefix(80)), \(p.day(event.startDate))" }

    private static func isAllowed() async -> Bool {
        if #available(iOS 17.0, *) { return (try? await store.requestFullAccessToEvents()) ?? false }
        return (try? await store.requestAccess(to: .event)) ?? false
    }
}
