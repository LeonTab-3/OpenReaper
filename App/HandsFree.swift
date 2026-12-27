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
        } else {
            page?.evaluateJavaScript("window.__reaperRest?.()", completionHandler: nil)
            ears.stop()
        }
    }

    /// iOS puts a page to sleep behind another app, unless Reaper still waits for an answer from it.
    private func keepAwake(_ page: WKWebView?) {
        Task { _ = try? await page?.callAsyncJavaScript("return new Promise((done) => { window.__reaperRest = () => done(true); })", contentWorld: .page) }
    }

    /// In front again: whatever took the microphone away meanwhile, the page listens again.
    private func back() {
        guard isOn else { return }
        page?.evaluateJavaScript("window.dispatchEvent(new Event('reaper-front'))", completionHandler: nil)
    }

    /// A phone call took the microphone, and iOS gives it back only in front.
    private func lost() {
        guard isOn else { return }
        let content = UNMutableNotificationContent()
        content.title = "Reaper"
        content.body = NSLocalizedString("deaf", comment: "")
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: "deaf", content: content, trigger: nil))
        ears.stop()
    }
}
