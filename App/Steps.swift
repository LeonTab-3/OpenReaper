import CoreMotion
import ReaperCore

/// How far you walked. The iPhone counts by itself, Reaper only reads it when you ask.
@MainActor
enum Steps {
    private static let counter = CMPedometer()

    static func said(yesterday: Bool, _ p: Phrases) async -> String {
        guard CMPedometer.isStepCountingAvailable() else { return p.say("This device counts no steps.", "Dieses Gerät zählt keine Schritte.") }
        let today = Calendar.current.startOfDay(for: Date())
        let start = yesterday ? Calendar.current.date(byAdding: .day, value: -1, to: today) ?? today : today
        guard let (steps, metres) = await walked(from: start, to: yesterday ? today : Date()) else {
            return p.say("Please allow Reaper motion and fitness in the Settings app.", "Bitte erlaube Reaper Bewegung und Fitness in den Einstellungen.")
        }
        let day = yesterday ? p.say("Yesterday", "Gestern") : p.say("Today", "Heute")
        let count = steps.formatted(.number.locale(Locale(identifier: p.say("en_US", "de_DE"))))
        let way = (metres / 1000).formatted(.number.precision(.fractionLength(1)).locale(Locale(identifier: p.say("en_US", "de_DE"))))
        return metres > 0 ? p.say("\(day): \(count) steps, about \(way) kilometres.", "\(day): \(count) Schritte, etwa \(way) Kilometer.") : p.say("\(day): \(count) steps.", "\(day): \(count) Schritte.")
    }

    private static func walked(from start: Date, to end: Date) async -> (Int, Double)? {
        await withCheckedContinuation { done in
            counter.queryPedometerData(from: start, to: end) { data, _ in
                done.resume(returning: data.map { ($0.numberOfSteps.intValue, $0.distance?.doubleValue ?? 0) })
            }
        }
    }
}
