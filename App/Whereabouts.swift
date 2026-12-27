import CoreLocation
import UIKit
import ReaperCore

/// Where you are. Only looked at when you ask, and only sent after your yes.
final class Whereabouts: NSObject, CLLocationManagerDelegate {
    private static let carKey = "car.place"
    private static let patience: Duration = .seconds(25)
    @MainActor private static var current: Whereabouts?

    @MainActor static func run(_ r: InstantCommands.Request, _ p: Phrases) async -> String? {
        if r.action == "findcar" { return await wayToCar(p) }
        guard let here = await now() else {
            return p.say("I don't know where you are. Please allow Reaper your location in the Settings app.", "Ich weiß nicht, wo du bist. Bitte erlaube Reaper deinen Standort in den Einstellungen.")
        }
        let (latitude, longitude) = (here.coordinate.latitude, here.coordinate.longitude)
        switch r.action {
        case "park":
            UserDefaults.standard.set([latitude, longitude], forKey: carKey)
            return p.say("Got it. Ask me “Where is my car?”.", "Gemerkt. Frag mich später: „Wo steht mein Auto?“")
        case "sendplace":
            guard let who = r.who else { return nil }
            let kind = r.kind ?? "whatsapp"
            let street = await address(of: here)
            let text = p.say("I am here", "Ich bin hier") + (street.map { ": \($0)" } ?? "") + " " + OutLinks.place(latitude, longitude)
            guard let post = OutLinks.Post(rawValue: kind) else { return await PeopleActions.write(text, to: who, by: kind, p) }
            return await PeopleActions.send(text, to: who, post, spoken: p.say("your location", "dein Standort") + (street.map { ", \($0)" } ?? ""), p)
        case _ where r.kind == "height":
            guard here.verticalAccuracy > 0 else { return p.say("I can't tell the height here.", "Die Höhe kann ich hier nicht messen.") }
            let metres = Int(here.altitude.rounded())
            return p.say("About \(metres) metres above the sea.", "Etwa \(metres) Meter über dem Meer.")
        case _ where r.kind == "speed":
            guard here.speed >= 0 else { return p.say("I can't tell your speed yet. Ask again while you move.", "Dein Tempo sehe ich noch nicht. Frag nochmal, wenn du unterwegs bist.") }
            let speed = Int((here.speed * 3.6).rounded())
            return speed < 2 ? p.say("You are standing still.", "Du stehst.") : p.say("About \(speed) kilometres per hour.", "Etwa \(speed) Kilometer pro Stunde.")
        default:
            guard let street = await address(of: here) else { return p.say("I have the place, but no street without internet.", "Ich habe den Ort, aber ohne Internet keine Straße dazu.") }
            return p.say("You are here: \(street).", "Du bist hier: \(street).")
        }
    }

    /// For the weather: the town, and the place about a kilometre exact.
    @MainActor static func town() async -> [String: Any] {
        guard let here = await now() else { return [:] }
        let city = (try? await CLGeocoder().reverseGeocodeLocation(here).first)?.locality
        let rough = { (n: Double) in (n * 100).rounded() / 100 }
        return ["latitude": rough(here.coordinate.latitude), "longitude": rough(here.coordinate.longitude), "city": city ?? ""]
    }

    @MainActor private static func wayToCar(_ p: Phrases) async -> String? {
        guard let place = UserDefaults.standard.array(forKey: carKey) as? [Double], place.count == 2 else {
            return p.say("You haven't told me where you parked. Say “Remember where I park”.", "Du hast mir noch nicht gesagt, wo du parkst. Sag beim Parken: „Merk dir, wo ich parke“.")
        }
        guard let url = OutLinks.walk(to: place[0], place[1]), await UIApplication.shared.open(url) else { return nil }
        return p.say("This way to your car.", "Hier geht es zu deinem Auto.")
    }

    private static func address(of place: CLLocation) async -> String? {
        guard let mark = try? await CLGeocoder().reverseGeocodeLocation(place).first else { return nil }
        let street = [mark.thoroughfare, mark.subThoroughfare].compactMap { $0 }.joined(separator: " ")
        let whole = [street.isEmpty ? mark.name ?? "" : street, mark.locality ?? ""].filter { !$0.isEmpty }.joined(separator: ", ")
        return whole.isEmpty ? nil : whole
    }

    // MARK: Asking iOS once
    private let manager = CLLocationManager()
    private var waiting: CheckedContinuation<CLLocation?, Never>?

    @MainActor private static func now() async -> CLLocation? {
        current?.finish(nil) // one at a time
        let one = Whereabouts()
        current = one
        return await withCheckedContinuation { done in
            one.waiting = done
            one.manager.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
            one.manager.delegate = one // iOS answers at once with what you allowed so far
            Task { @MainActor in
                try? await Task.sleep(for: patience)
                one.finish(nil)
            }
        }
    }

    private func finish(_ place: CLLocation?) {
        waiting?.resume(returning: place)
        waiting = nil
    }

    func locationManagerDidChangeAuthorization(_ manager: CLLocationManager) {
        switch manager.authorizationStatus {
        case .notDetermined: manager.requestWhenInUseAuthorization()
        case .authorizedAlways, .authorizedWhenInUse: manager.requestLocation()
        default: finish(nil)
        }
    }

    func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) { finish(locations.last) }
    func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) { finish(nil) }
}
