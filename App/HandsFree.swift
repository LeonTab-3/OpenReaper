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
    private static let patience: TimeInterval = 2.5
    private static let shortPatience: TimeInterval = 1
    private static let mostMisses = 2
    private var slept = false
    private var isLost = false // a phone call has the microphone
    private var misses = 0
    /// Nobody listens or talks, and the page can't: somebody has to take over.
    var onSilence: (() -> Void)?
    var isQuiet: () -> Bool = { false }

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
        guard isBehind else { return misses = 0 }
        keepAwake(page)
        Task { await lookAfter() }
    }

    /// The page fell asleep in the middle of an answer: without this Reaper would stay deaf until you open it.
    private func lookAfter() async {
        guard !isLost, isQuiet() else { return misses = 0 }
        misses = await answers(within: Self.patience) ? 0 : misses + 1
        guard misses >= Self.mostMisses, isOn, isBehind, isQuiet() else { return }
        misses = 0
        slept = true
        onSilence?()
    }

    /// Whether iOS has put the page to sleep. A look at it often wakes it.
    func pageSleeps() async -> Bool {
        guard isOn, isBehind else { return false }
        keepAwake(page)
        slept = await !answers(within: slept ? Self.shortPatience : Self.patience)
        return slept && isBehind
    }

    private var isBehind: Bool { UIApplication.shared.applicationState == .background }

    private func answers(within patience: TimeInterval) async -> Bool {
        let asked = Date()
        Task { [weak self] in
            if (try? await self?.page?.callAsyncJavaScript("return true", contentWorld: .page)) != nil { self?.lastSign = Date() }
        }
        while lastSign < asked, Date().timeIntervalSince(asked) < patience { try? await Task.sleep(for: .milliseconds(50)) }
        return lastSign >= asked
    }

    static func note(_ id: String, body: String) {
        let content = UNMutableNotificationContent()
        content.title = "Reaper"
        content.body = body
        UNUserNotificationCenter.current().add(UNNotificationRequest(identifier: id, content: content, trigger: nil))
    }

    /// In front again: whatever took the microphone away meanwhile, the page listens again.
    private func back() {
        isLost = false
        guard isOn else { return }
        page?.evaluateJavaScript("window.dispatchEvent(new Event('reaper-front'))", completionHandler: nil)
    }

    /// A phone call took the microphone, and iOS gives it back only in front.
    private func lost() {
        guard isOn else { return }
        isLost = true
        Self.note("deaf", body: NSLocalizedString("deaf", comment: ""))
        ears.stop()
    }
}
