import CoreLocation
import EventKit
import ReaperCore

/// Your lists in Apple's Reminders app: "Setz Milch auf die Einkaufsliste".
@MainActor
final class Lists {
    private static let most = 15 // more nobody wants to hear
    private static let nearHome = 150.0 // metres
    private let store = EKEventStore()

    func add(_ text: String, shopping: Bool, _ p: Phrases) async -> String? {
        guard !text.isEmpty else { return nil }
        guard await isAllowed() else { return Self.refused(p) }
        guard let list = shopping ? shoppingList(p) : store.defaultCalendarForNewReminders() else { return p.say("I found no list to write to.", "Ich finde keine Liste, in die ich schreiben kann.") }
        let things = shopping ? Self.things(in: text) : [text]
        do {
            for thing in things {
                let entry = EKReminder(eventStore: store)
                entry.title = String(thing.prefix(200))
                entry.calendar = list
                try store.save(entry, commit: false)
            }
            try store.commit()
        } catch {
            store.reset()
            return p.say("The Reminders app didn't take it.", "Die App Erinnerungen hat es nicht angenommen.")
        }
        return p.say("Noted: \(things.joined(separator: ", ")).", "Notiert: \(things.joined(separator: ", ")).")
    }

    func read(shopping: Bool, _ p: Phrases) async -> String? {
        guard await isAllowed() else { return Self.refused(p) }
        let list = shopping ? existingShoppingList() : store.defaultCalendarForNewReminders()
        guard let list else { return p.say("It is empty.", "Da steht nichts drauf.") }
        let open = store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: [list])
        let titles: [String] = await withCheckedContinuation { done in
            store.fetchReminders(matching: open) { found in done.resume(returning: (found ?? []).compactMap(\.title)) }
        }
        guard !titles.isEmpty else { return p.say("It is empty.", "Da steht nichts drauf.") }
        let rest = titles.count - Self.most
        let more = rest > 0 ? p.say(" and \(rest) more", " und \(rest) weitere") : ""
        return p.say("On it: ", "Darauf steht: ") + titles.prefix(Self.most).joined(separator: ", ") + more + "."
    }

    /// "Streich Milch von der Liste": ticks it off, on the shopping list or your own.
    func done(_ text: String, _ p: Phrases) async -> String? {
        guard !text.isEmpty else { return nil }
        guard await isAllowed() else { return Self.refused(p) }
        let lists = [existingShoppingList(), store.defaultCalendarForNewReminders()].compactMap { $0 }
        guard !lists.isEmpty else { return p.say("I found no list.", "Ich finde keine Liste.") }
        let open = store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: lists)
        let ids: [String] = await withCheckedContinuation { done in
            store.fetchReminders(matching: open) { found in
                done.resume(returning: (found ?? []).filter { ListWords.fits($0.title ?? "", text) }.map(\.calendarItemIdentifier))
            }
        }
        guard ids.count == 1, let entry = store.calendarItem(withIdentifier: ids[0]) as? EKReminder else {
            return ids.isEmpty ? p.say("\(text) isn't on your list.", "\(text) steht nicht auf deiner Liste.") : p.say("Several fit \(text). Say it more exactly.", "Da passt mehreres zu \(text). Sag es genauer.")
        }
        let title = entry.title ?? text
        entry.isCompleted = true
        guard (try? store.save(entry, commit: true)) != nil else { store.reset(); return p.say("The Reminders app didn't take it.", "Die App Erinnerungen hat es nicht angenommen.") }
        return p.say("Ticked off: \(title).", "Abgehakt: \(title).")
    }

    /// "Lösch die Einkaufsliste": everything is ticked off, so nothing is lost if you didn't mean it.
    func clear(_ p: Phrases) async -> String? {
        guard await isAllowed() else { return Self.refused(p) }
        guard let list = existingShoppingList() else { return p.say("It is empty.", "Da steht nichts drauf.") }
        let open = store.predicateForIncompleteReminders(withDueDateStarting: nil, ending: nil, calendars: [list])
        let ids: [String] = await withCheckedContinuation { done in
            store.fetchReminders(matching: open) { found in done.resume(returning: (found ?? []).map(\.calendarItemIdentifier)) }
        }
        let entries = ids.compactMap { store.calendarItem(withIdentifier: $0) as? EKReminder }
        guard !entries.isEmpty else { return p.say("It is empty.", "Da steht nichts drauf.") }
        do {
            for entry in entries {
                entry.isCompleted = true
                try store.save(entry, commit: false)
            }
            try store.commit()
        } catch {
            store.reset()
            return p.say("The Reminders app didn't take it.", "Die App Erinnerungen hat es nicht angenommen.")
        }
        return p.say("The shopping list is empty. I ticked off \(entries.count).", "Die Einkaufsliste ist leer, \(entries.count) abgehakt.")
    }

    /// Apple's Reminders app watches the place by itself, so Reaper needs no location in the background.
    func remind(_ text: String, at address: String, whenLeaving: Bool, _ p: Phrases) async -> String? {
        guard !text.isEmpty, !address.isEmpty else { return nil }
        guard await isAllowed() else { return Self.refused(p) }
        guard let spot = try? await CLGeocoder().geocodeAddressString(address).first?.location else { return p.say("I can't find your address on the map.", "Deine Adresse finde ich nicht auf der Karte. Sag sie mir nochmal: „Mein Zuhause ist“ und dann Straße, Nummer und Ort.") }
        guard let list = store.defaultCalendarForNewReminders() else { return p.say("I found no list to write to.", "Ich finde keine Liste, in die ich schreiben kann.") }
        let place = EKStructuredLocation(title: p.say("Home", "Zuhause"))
        place.geoLocation = spot
        place.radius = Self.nearHome
        let alarm = EKAlarm()
        alarm.structuredLocation = place
        alarm.proximity = whenLeaving ? .leave : .enter
        let entry = EKReminder(eventStore: store)
        entry.title = String(text.prefix(200))
        entry.calendar = list
        entry.addAlarm(alarm)
        guard (try? store.save(entry, commit: true)) != nil else { store.reset(); return p.say("The Reminders app didn't take it.", "Die App Erinnerungen hat es nicht angenommen.") }
        return whenLeaving ? p.say("I'll remind you when you leave: \(text).", "Wenn du losgehst, erinnere ich dich: \(text).") : p.say("I'll remind you at home: \(text).", "Zu Hause erinnere ich dich: \(text).")
    }

    /// "Milch, Eier und Brot" are three things.
    private static func things(in text: String) -> [String] {
        text.replacingOccurrences(of: " und ", with: ",").split(separator: ",").map { $0.trimmingCharacters(in: .whitespaces) }.filter { !$0.isEmpty }
    }

    private func existingShoppingList() -> EKCalendar? {
        store.calendars(for: .reminder).first { ["einkaufsliste", "einkaufen", "einkauf", "shopping list", "shopping"].contains($0.title.lowercased()) && $0.allowsContentModifications }
    }

    private func shoppingList(_ p: Phrases) -> EKCalendar? {
        if let known = existingShoppingList() { return known }
        guard let source = store.defaultCalendarForNewReminders()?.source else { return nil }
        let new = EKCalendar(for: .reminder, eventStore: store)
        new.title = p.say("Shopping list", "Einkaufsliste")
        new.source = source
        return (try? store.saveCalendar(new, commit: true)) == nil ? store.defaultCalendarForNewReminders() : new
    }

    private func isAllowed() async -> Bool {
        if #available(iOS 17.0, *) { return (try? await store.requestFullAccessToReminders()) ?? false }
        return (try? await store.requestAccess(to: .reminder)) ?? false
    }

    private static func refused(_ p: Phrases) -> String {
        p.say("Please allow Reaper your reminders in the Settings app.", "Bitte erlaube Reaper deine Erinnerungen in den Einstellungen.")
    }
}
