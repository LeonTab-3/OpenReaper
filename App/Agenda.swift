import EventKit
import ReaperCore

/// Your calendar and open reminders, read only when you ask for them. Reaper never changes them.
@MainActor
final class Agenda {
    private let store = EKEventStore()

    /// Refuses with "no-access" when you allow neither.
    func lines(_ day: AgendaDay) async throws -> [String] {
        try await lines(in: day.range(from: Date(), calendar: .current), as: day, overdueToo: day != .tomorrow)
    }

    /// One day by its date: "2027-01-01".
    func lines(on date: String) async throws -> [String] {
        guard let range = AgendaDate.range(date, calendar: .current) else { throw Refusal("Unknown day") }
        return try await lines(in: range, as: .today, overdueToo: false)
    }

    private func lines(in range: DateInterval, as day: AgendaDay, overdueToo: Bool) async throws -> [String] {
        let calendar = Calendar.current
        let seesEvents = await allowed(.event)
        let seesReminders = await allowed(.reminder)
        guard seesEvents || seesReminders else { throw Refusal("no-access") }
        let entries = (seesEvents ? events(in: range) : []) + (seesReminders ? await reminders(until: range.end, calendar: calendar, from: overdueToo ? nil : range.start) : [])
        return AgendaEntry.lines(entries, day: day, calendar: calendar)
    }

    private func allowed(_ type: EKEntityType) async -> Bool {
        if #available(iOS 17.0, *) {
            let granted = type == .event ? try? await store.requestFullAccessToEvents() : try? await store.requestFullAccessToReminders()
            return granted ?? false
        }
        return (try? await store.requestAccess(to: type)) ?? false
    }

    private func events(in range: DateInterval) -> [AgendaEntry] {
        store.events(matching: store.predicateForEvents(withStart: range.start, end: range.end, calendars: nil)).map {
            AgendaEntry(title: $0.title ?? "", start: $0.startDate, allDay: $0.isAllDay)
        }
    }

    /// Reminders that are due by then, overdue ones too.
    private func reminders(until end: Date, calendar: Calendar, from start: Date?) async -> [AgendaEntry] {
        let due = store.predicateForIncompleteReminders(withDueDateStarting: start, ending: end, calendars: nil)
        return await withCheckedContinuation { done in
            store.fetchReminders(matching: due) { found in
                done.resume(returning: (found ?? []).compactMap { reminder in
                    guard let parts = reminder.dueDateComponents, let date = calendar.date(from: parts) else { return nil }
                    return AgendaEntry(title: reminder.title ?? "", start: date, allDay: parts.hour == nil)
                })
            }
        }
    }
}
