import CoreLocation
import ReaperCore

/// Which way the top of the phone points. Needs no permission.
@MainActor
final class Compass: NSObject, CLLocationManagerDelegate {
    private static let patience: Duration = .seconds(4)
    private static var current: Compass?
    private let manager = CLLocationManager()
    private var waiting: CheckedContinuation<Double?, Never>?

    static func said(_ p: Phrases) async -> String {
        guard CLLocationManager.headingAvailable() else { return p.say("This device has no compass.", "Dieses Gerät hat keinen Kompass.") }
        guard let degrees = await heading() else { return p.say("The compass is disturbed. Hold the phone flat and away from metal.", "Der Kompass ist gestört. Halt das Handy flach und weg von Metall.") }
        return p.say("The top of your phone points \(Heading.english(degrees)), \(Int(degrees)) degrees.", "Die Oberkante deines Handys zeigt nach \(Heading.german(degrees)), \(Int(degrees)) Grad. Norden ist \(Heading.north(from: degrees)).")
    }

    private static func heading() async -> Double? {
        current?.finish(nil)
        let one = Compass()
        current = one
        return await withCheckedContinuation { done in
            one.waiting = done
            one.manager.delegate = one
            one.manager.startUpdatingHeading()
            Task {
                try? await Task.sleep(for: patience)
                one.finish(nil)
            }
        }
    }

    private func finish(_ degrees: Double?) {
        manager.stopUpdatingHeading()
        waiting?.resume(returning: degrees)
        waiting = nil
    }

    nonisolated func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        guard newHeading.headingAccuracy >= 0 else { return }
        let degrees = newHeading.trueHeading >= 0 ? newHeading.trueHeading : newHeading.magneticHeading
        Task { @MainActor in self.finish(degrees) }
    }
}
