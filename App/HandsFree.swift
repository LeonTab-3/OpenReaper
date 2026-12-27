import UIKit
import ReaperCore
import UserNotifications
import WebKit

/// Reaper listens for its name the whole time, also while another app is in front or the screen is off.
/// It ends when you switch it off or swipe Reaper away: iOS lets no closed app listen.
@MainActor
final class HandsFree {
    private let ears: Ears
    private weak var page: WKWebView?
    private(set) var isOn = false
    private var lastSign = Date.distantPast // of life, from the page
    private var pulse: Task<Void, Never>?
    private static let beat: Duration = .seconds(8)
    private static let patience: Duration = .seconds(4)

    init(ears: Ears) {
        self.ears = ears
        ears.microphone.onLost = { [weak self] in self?.lost() }
        _ = NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.back() }
        }
    }

    func turn(_ on: Bool, page: WKWebView?) {
        guard on != isOn else { return }
        isOn = on
        self.page = page
        AudioSession.isHandsFree = on
        if on {
            keepAwake(page)
            pulse = Task { [weak self] in
                while !Task.isCancelled {
                    try? await Task.sleep(for: Self.beat)
                    if !Task.isCancelled { self?.check() }
                }
            }
        } else {
            pulse?.cancel()
            page?.evaluateJavaScript("window.__reaperRest?.()", completionHandler: nil)
            ears.stop()
        }
    }

    /// iOS puts a page to sleep behind another app, unless Reaper still waits for an answer from it.
    private func keepAwake(_ page: WKWebView?) {
        Task { _ = try? await page?.callAsyncJavaScript("window.__reaperRest?.(); return new Promise((done) => { window.__reaperRest = () => done(true); })", contentWorld: .page) }
    }

    /// Every few seconds: is the page still awake, and does the microphone still hear?
    private func check() {
        guard isOn else { return }
        if ears.microphone.isDeaf, ears.microphone.revive() { back() }
        if UIApplication.shared.applicationState == .background { keepAwake(page) }
    }

    /// Somebody called Reaper. Should iOS have put the page to sleep, this wakes it, or says so: never silence.
    func called(_ sentence: String, _ p: Phrases, say: @escaping @MainActor (String) async -> Void) {
        guard isOn, UIApplication.shared.applicationState == .background else { return }
        keepAwake(page)
        let asked = Date()
        Task { [weak self] in
            if (try? await self?.page?.callAsyncJavaScript("return true", contentWorld: .page)) != nil { self?.lastSign = Date() }
        }
        Task {
            try? await Task.sleep(for: Self.patience)
            guard lastSign < asked, UIApplication.shared.applicationState == .background else { return }
            note("asleep", body: p.say("You said: \(sentence). Tap here and I answer.", "Du hast gesagt: \(sentence). Tipp hier, dann antworte ich."))
            await say(p.say("I heard you, but iOS put me to sleep. Tap the message.", "Ich habe dich gehört, Boss, aber iOS hat mich schlafen gelegt. Tipp auf die Nachricht."))
        }
    }

    private func note(_ id: String, body: String) {
        let content = UNMutableNotificationContent()
        content.title = "Reaper"
        content.body = body
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: content, trigger: nil))
    }

    /// In front again: whatever took the microphone away meanwhile, the page listens again.
    private func back() {
        guard isOn else { return }
        page?.evaluateJavaScript("window.dispatchEvent(new Event('reaper-front'))", completionHandler: nil)
    }

    /// A phone call took the microphone, and iOS gives it back only in front.
    private func lost() {
        guard isOn else { return }
        note("deaf", body: NSLocalizedString("deaf", comment: ""))
        ears.stop()
    }
}
