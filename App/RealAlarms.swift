import Foundation
#if canImport(AlarmKit)
import AlarmKit
import SwiftUI

/// Alarms like the ones of the Clock app: they ring in silent mode too and stay until you stop them. New in iOS 26.
@available(iOS 26.0, *)
enum RealAlarms {
    struct Nothing: AlarmMetadata {}

    /// False when you don't allow alarms or iOS refuses this one.
    static func add(_ id: UUID, _ title: String, at date: Date, days: [Int], stop: String) async -> Bool {
        do {
            guard try await AlarmManager.shared.requestAuthorization() == .authorized else { return false }
            let button = AlarmButton(text: LocalizedStringResource(stringLiteral: stop), textColor: .white, systemImageName: "stop.fill")
            let alert = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: title), stopButton: button)
            let look = AlarmAttributes<Nothing>(presentation: AlarmPresentation(alert: alert), tintColor: .red)
            _ = try await AlarmManager.shared.schedule(id: id, configuration: .alarm(schedule: schedule(date, days), attributes: look))
            return true
        } catch { return false }
    }

    private static func schedule(_ date: Date, _ days: [Int]) -> Alarm.Schedule {
        guard !days.isEmpty else { return .fixed(date) }
        let week: [Locale.Weekday] = [.sunday, .monday, .tuesday, .wednesday, .thursday, .friday, .saturday]
        let time = Calendar.current.dateComponents([.hour, .minute], from: date)
        return .relative(.init(time: .init(hour: time.hour ?? 0, minute: time.minute ?? 0), repeats: .weekly(days.filter { (1...7).contains($0) }.map { week[$0 - 1] })))
    }

    static func ids() -> [String] { ((try? AlarmManager.shared.alarms) ?? []).map(\.id.uuidString) }

    /// Also one that is ringing right now.
    static func cancel(_ id: UUID) {
        try? AlarmManager.shared.stop(id: id)
        try? AlarmManager.shared.cancel(id: id)
    }
}
#endif
