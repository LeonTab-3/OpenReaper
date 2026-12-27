import Foundation
import ReaperCore
import UserNotifications

/// Alarms, timers and reminders: iOS rings them, also when Reaper is closed.
@MainActor
final class Reminders: NSObject, UNUserNotificationCenterDelegate {
    private static let wanted = "wanted"
    private let center = UNUserNotificationCenter.current()
    /// You tapped a message that offered to do something.
    var onTap: ((InstantCommands.Request) -> Void)?

    override init() {
        super.init()
        center.delegate = self
    }

    enum Rings { case asAlarm, asNotification, notAllowed }

    /// Rings at `date`, and again on `days` (1 is Sunday). A real alarm from iOS 26 on, else a notification.
    func ring(_ kind: Pending.Kind, title: String, text: String, at date: Date, days: [Int] = [], stop: String, order: InstantCommands.Request? = nil) async -> Rings {
        let alarmId = UUID()
        if kind != .reminder, await alarm(alarmId, text.isEmpty || kind == .timer ? title : text, at: date, days: days, stop: stop) {
            ledger.append(Pending(id: alarmId.uuidString, kind: kind, at: date, text: kind == .timer ? "" : text, days: days))
            return .asAlarm
        }
        guard await notify(id: alarmId.uuidString, title: title, text: text, at: date, days: days, isTimer: kind == .timer, order: order) else { return .notAllowed }
        ledger.append(Pending(id: alarmId.uuidString, kind: kind, at: date, text: kind == .timer ? "" : text, days: days))
        return .asNotification
    }

    private func alarm(_ id: UUID, _ title: String, at date: Date, days: [Int], stop: String) async -> Bool {
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) { return await RealAlarms.add(id, title, at: date, days: days, stop: stop) }
        #endif
        return false
    }

    /// False when you don't allow notifications.
    private func notify(id: String, title: String, text: String, at date: Date, days: [Int], isTimer: Bool, order: InstantCommands.Request?) async -> Bool {
        guard (try? await center.requestAuthorization(options: [.alert, .sound])) == true else { return false }
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = String(text.prefix(100))
        content.sound = .defaultRingtone
        if let order = order.flatMap({ try? JSONEncoder().encode($0) }) { content.userInfo = [Self.wanted: order] } // a tap does it
        do {
            for (n, trigger) in Self.triggers(at: date, days: days, isTimer: isTimer).enumerated() {
                try await center.add(UNNotificationRequest(identifier: "\(id)#\(n)", content: content, trigger: trigger))
            }
            return true
        } catch {
            center.removePendingNotificationRequests(withIdentifiers: Self.requests(id))
            return false
        }
    }

    private static func triggers(at date: Date, days: [Int], isTimer: Bool) -> [UNNotificationTrigger] {
        if isTimer { return [UNTimeIntervalNotificationTrigger(timeInterval: max(1, date.timeIntervalSinceNow), repeats: false)] }
        if days.isEmpty { return [UNCalendarNotificationTrigger(dateMatching: Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: date), repeats: false)] }
        let time = Calendar.current.dateComponents([.hour, .minute], from: date)
        if Set(days).count == 7 { return [UNCalendarNotificationTrigger(dateMatching: time, repeats: true)] }
        return days.map { UNCalendarNotificationTrigger(dateMatching: DateComponents(hour: time.hour, minute: time.minute, weekday: $0), repeats: true) }
    }

    private static func requests(_ id: String) -> [String] { (0..<7).map { "\(id)#\($0)" } }

    // MARK: What will still ring
    /// iOS doesn't say what an alarm was for, so Reaper remembers it.
    private var ledger: [Pending] {
        get { UserDefaults.standard.data(forKey: "pending").flatMap { try? JSONDecoder().decode([Pending].self, from: $0) } ?? [] }
        set { UserDefaults.standard.set(try? JSONEncoder().encode(newValue), forKey: "pending") }
    }

    func pending() async -> [Pending] {
        let waiting = Set(await center.pendingNotificationRequests().map { $0.identifier.components(separatedBy: "#")[0] })
        var alive = waiting
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) { alive.formUnion(RealAlarms.ids()) }
        #endif
        ledger = ledger.filter { alive.contains($0.id) }
        return ledger
    }

    func cancel(_ gone: [Pending]) {
        center.removePendingNotificationRequests(withIdentifiers: gone.flatMap { Self.requests($0.id) })
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) { gone.compactMap { UUID(uuidString: $0.id) }.forEach(RealAlarms.cancel) }
        #endif
        let ids = Set(gone.map(\.id))
        ledger = ledger.filter { !ids.contains($0.id) }
    }

    /// Behind another app Reaper can't open anything itself. Tapping this message brings it to the front, and then it can.
    func offer(_ request: InstantCommands.Request, title: String, text: String) async -> Bool {
        guard (try? await center.requestAuthorization(options: [.alert, .sound])) == true, let order = try? JSONEncoder().encode(request) else { return false }
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = text
        content.sound = .default
        content.userInfo = [Self.wanted: order]
        // One at a time: a newer wish takes the place of the last one.
        return (try? await center.add(UNNotificationRequest(identifier: Self.wanted, content: content, trigger: nil))) != nil
    }

    /// Says something in a message, right now.
    func tell(_ text: String) async {
        let content = UNMutableNotificationContent()
        content.title = "Reaper"
        content.body = text
        try? await center.add(UNNotificationRequest(identifier: "told", content: content, trigger: nil))
    }

    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive response: UNNotificationResponse,
                                            withCompletionHandler completionHandler: @escaping () -> Void) {
        let order = response.notification.request.content.userInfo["wanted"] as? Data
        completionHandler()
        guard let request = order.flatMap({ try? JSONDecoder().decode(InstantCommands.Request.self, from: $0) }) else { return }
        Task { @MainActor in self.onTap?(request) }
    }

    /// Rings while Reaper is open, too.
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent notification: UNNotification,
                                            withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) {
        completionHandler([.banner, .list, .sound])
    }
}
