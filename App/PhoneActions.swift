import EventKit
import Photos
import UIKit
import ReaperCore
import Vision

/// More of what Reaper does on the PC, the way iOS allows it: the screen's light, the phone's health, the clipboard,
/// your calendar, the way to a place, messages. `run` gives what Reaper says, or nil when it is none of these.
@MainActor
final class PhoneActions {
    private static let step: CGFloat = 0.25
    private let store = EKEventStore()

    func run(_ r: InstantCommands.Request, text: String, _ p: Phrases) async -> String? {
        switch r.action {
        case "brighter": return shine(UIScreen.main.brightness + Self.step, p)
        case "darker": return shine(UIScreen.main.brightness - Self.step, p)
        case "brightness":
            guard let percent = r.number, (0...100).contains(percent) else { return nil }
            return shine(CGFloat(percent) / 100, p)
        case "status": return health(p)
        case "clipboard":
            guard let copied = UIPasteboard.general.string, !copied.isEmpty else { return p.say("There is no text in your clipboard.", "In deiner Zwischenablage ist kein Text.") }
            return p.say("Your clipboard says: ", "In deiner Zwischenablage steht: ") + copied.prefix(600)
        case "copy":
            UIPasteboard.general.string = text
            return p.say("Copied.", "Kopiert.")
        case "event": return await enter(text, at: r.date, p)
        case "route":
            var place = text
            if let who = r.who, let home = await AddressBook.home(of: who) { place = home }
            return await open(OutLinks.route(to: place, by: OutLinks.Way(rawValue: r.kind ?? "")), p) ? p.say("Here is the way: \(text).", "Hier ist der Weg: \(text).") : nil
        case "steps": return await Steps.said(yesterday: r.kind == "yesterday", p)
        case "birthdays": return await birthdays(today: r.kind == "today", p)
        case "web":
            return await open(OutLinks.web(text), p) ? p.say("Here you go.", "Hier, bitte.") : nil
        case "message":
            guard let post = OutLinks.Post(rawValue: r.kind ?? "") else { return nil }
            return await open(OutLinks.message(post, text), p) ? p.say("It is written. Pick who gets it and press send.", "Steht. Such aus, wer sie kriegt, und tipp auf Senden.") : nil
        default: return nil
        }
    }

    private func open(_ url: URL?, _ p: Phrases) async -> Bool {
        guard let url else { return false }
        return await UIApplication.shared.open(url)
    }

    // MARK: The phone itself
    private func shine(_ wanted: CGFloat, _ p: Phrases) -> String {
        let light = min(max(wanted, 0), 1)
        UIScreen.main.brightness = light
        let percent = Int((light * 100).rounded())
        return p.say("Brightness \(percent) percent.", "Helligkeit \(percent) Prozent.")
    }

    private func health(_ p: Phrases) -> String {
        let device = UIDevice.current
        device.isBatteryMonitoringEnabled = true
        let info = ProcessInfo.processInfo
        var parts: [String] = []
        if device.batteryLevel >= 0 {
            let percent = Int((device.batteryLevel * 100).rounded())
            parts.append(p.say("Battery \(percent) percent", "Akku \(percent) Prozent"))
        }
        if let disk = try? URL.homeDirectory.resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey, .volumeTotalCapacityKey]),
           let free = disk.volumeAvailableCapacityForImportantUsage, let all = disk.volumeTotalCapacity {
            parts.append(p.say("\(Self.gigabytes(free)) of \(Self.gigabytes(Int64(all))) gigabytes free", "\(Self.gigabytes(free)) von \(Self.gigabytes(Int64(all))) Gigabyte frei"))
        }
        parts.append(p.say("\(Self.gigabytes(Int64(info.physicalMemory))) gigabytes of memory", "\(Self.gigabytes(Int64(info.physicalMemory))) Gigabyte Arbeitsspeicher"))
        let isHot = info.thermalState == .serious || info.thermalState == .critical
        parts.append(isHot ? p.say("and it is hot, give it a break", "und es ist heiß, gönn ihm eine Pause") : p.say("temperature fine", "Temperatur in Ordnung"))
        if info.isLowPowerModeEnabled { parts.append(p.say("low power mode is on", "der Stromsparmodus ist an")) }
        return p.say("iOS \(device.systemVersion). ", "iOS \(device.systemVersion). ") + parts.joined(separator: ", ") + "."
    }

    private static func gigabytes(_ bytes: Int64) -> Int { Int((Double(bytes) / 1_000_000_000).rounded()) }

    private func birthdays(today: Bool, _ p: Phrases) async -> String {
        guard let next = await AddressBook.birthdays(within: today ? 0 : 60) else { return p.say("Please allow Reaper your contacts in the Settings app.", "Bitte erlaube Reaper deine Kontakte in den Einstellungen.") }
        guard !next.isEmpty else { return today ? p.say("Nobody today.", "Heute niemand.") : p.say("Nobody in the next 60 days, as far as your contacts know.", "In den nächsten 60 Tagen niemand, der in deinen Kontakten einen Geburtstag stehen hat.") }
        let style = Date.FormatStyle(locale: Locale(identifier: p.say("en_US", "de_DE"))).day().month(.wide)
        return next.prefix(4).map { one in
            let when = one.days == 0 ? p.say("today", "heute") : one.days == 1 ? p.say("tomorrow", "morgen") : p.say("on \(one.date.formatted(style))", "am \(one.date.formatted(style))")
            return "\(one.name) \(when)"
        }.joined(separator: ", ") + "."
    }

    // MARK: Your calendar
    private func enter(_ title: String, at date: String?, _ p: Phrases) async -> String? {
        guard !title.isEmpty, let parts = date.flatMap(Moment.parts), let start = Calendar.current.date(from: parts) else { return nil }
        let refused = p.say("Please allow Reaper your calendar in the Settings app.", "Bitte erlaube Reaper deinen Kalender in den Einstellungen.")
        guard await isAllowed() else { return refused }
        guard let calendar = store.defaultCalendarForNewEvents else { return p.say("This phone has no calendar to write to.", "Auf diesem Handy gibt es keinen Kalender, in den ich schreiben kann.") }
        let event = EKEvent(eventStore: store)
        event.title = String(title.prefix(200))
        event.startDate = start
        event.endDate = start.addingTimeInterval(3600)
        event.calendar = calendar
        event.addAlarm(EKAlarm(relativeOffset: -1800))
        do { try store.save(event, span: .thisEvent) } catch { return p.say("The calendar didn't take it.", "Der Kalender hat es nicht angenommen.") }
        return p.say("It's in your calendar: \(title), \(p.day(start)).", "Steht im Kalender: \(title), \(p.day(start)).")
    }

    private func isAllowed() async -> Bool {
        if #available(iOS 17.0, *) { return (try? await store.requestFullAccessToEvents()) ?? false }
        return (try? await store.requestAccess(to: .event)) ?? false
    }

    // MARK: What is on the screen
    /// iOS shows no app what another one displays. Your newest screenshot it may read, on the phone itself.
    func screenshot() async throws -> String {
        let access = await PHPhotoLibrary.requestAuthorization(for: .readWrite)
        guard access == .authorized || access == .limited else { throw Refusal("no-access") }
        let newest = PHFetchOptions()
        newest.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: false)]
        newest.predicate = NSPredicate(format: "(mediaSubtypes & %d) != 0", PHAssetMediaSubtype.photoScreenshot.rawValue)
        newest.fetchLimit = 1
        guard let asset = PHAsset.fetchAssets(with: .image, options: newest).firstObject else { throw Refusal("no-screenshot") }
        guard let data = await Self.data(of: asset) else { throw Refusal("no-screenshot") }
        return try await Task.detached(priority: .userInitiated) { try Self.words(in: data) }.value
    }

    private static func data(of asset: PHAsset) async -> Data? {
        let how = PHImageRequestOptions()
        how.isNetworkAccessAllowed = true
        how.deliveryMode = .highQualityFormat
        return await withCheckedContinuation { done in
            PHImageManager.default().requestImageDataAndOrientation(for: asset, options: how) { data, _, _, _ in done.resume(returning: data) }
        }
    }

    private nonisolated static func words(in picture: Data) throws -> String {
        let look = VNRecognizeTextRequest()
        look.recognitionLevel = .accurate
        look.recognitionLanguages = ["de-DE", "en-US"]
        look.usesLanguageCorrection = true
        try VNImageRequestHandler(data: picture).perform([look])
        let lines = (look.results ?? []).compactMap { $0.topCandidates(1).first?.string }
        return String(lines.joined(separator: "\n").prefix(3000))
    }
}
