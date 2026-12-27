import UIKit
import ReaperCore
import WebKit

/// Shows Reaper's interface (frontend/), which ships inside the app, and connects it to the phone (Bridge).
final class WebHostController: UIViewController {
    /// The same address the Tauri app has on Apple devices: Reaper on the PC already allows it (server/app.py).
    static let scheme = "tauri"
    static let home = URL(string: "tauri://localhost/")!

    private var bridge: Bridge?
    private var webView: WKWebView!
    private var bottom: NSLayoutConstraint!

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(named: "LaunchBackground")
        webView = makeWebView()
        webView.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(webView)
        bottom = webView.bottomAnchor.constraint(equalTo: view.bottomAnchor)
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            bottom,
        ])
        NotificationCenter.default.addObserver(self, selector: #selector(keyboardMoved), name: UIResponder.keyboardWillChangeFrameNotification, object: nil)
        webView.load(URLRequest(url: Self.home))
    }

    private func makeWebView() -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(AppFiles(), forURLScheme: Self.scheme)
        config.allowsInlineMediaPlayback = true
        if #available(iOS 17.0, *) { config.preferences.inactiveSchedulingPolicy = .none } // it also has to answer behind another app
        config.mediaTypesRequiringUserActionForPlayback = [] // Reaper's voice from the PC speaks without a tap
        config.applicationNameForUserAgent = "ReaperIOS/\(Bridge.version)" // frontend/src/lib/platform.ts looks for it

        let bridge = Bridge()
        self.bridge = bridge
        config.userContentController.addScriptMessageHandler(bridge, contentWorld: .page, name: Bridge.name)
        if let file = Bundle.main.url(forResource: "bridge", withExtension: "js"), let source = try? String(contentsOf: file, encoding: .utf8) {
            // Only the page itself: the humanoid's frame runs code from a CDN and gets no way to the phone.
            config.userContentController.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        } else {
            assertionFailure("bridge.js is missing from the app")
        }

        #if DEBUG
        PageErrors.watch(config.userContentController)
        #endif
        let web = PageView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        #if DEBUG
        web.isInspectable = true
        #endif
        bridge.attach(web)
        return web
    }

    /// Makes room for the keyboard: the text box sits right above it.
    @objc private func keyboardMoved(_ note: Notification) {
        guard let frame = note.userInfo?[UIResponder.keyboardFrameEndUserInfoKey] as? CGRect, let window = view.window else { return }
        let inView = view.convert(window.convert(frame, from: nil), from: window)
        bottom.constant = -KeyboardRules.room(keyboard: inView, in: view.bounds)
        let seconds = note.userInfo?[UIResponder.keyboardAnimationDurationUserInfoKey] as? Double ?? 0.25
        UIView.animate(withDuration: seconds) { self.view.layoutIfNeeded() }
    }

    private func isOurs(_ origin: WKSecurityOrigin) -> Bool { origin.protocol == Self.scheme && origin.host == Self.home.host }
}

/// Without Apple's bar above the keyboard: on its side the iPhone has no room for it. A tap beside the text box
/// puts the keyboard away instead (frontend/src/lib/keyboard.ts).
private final class PageView: WKWebView {
    override var inputAccessoryView: UIView? { nil }
}

extension WebHostController: WKNavigationDelegate {
    /// Reaper's own pages stay here. A link to the web opens in your browser.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if url.scheme == Self.scheme || ["about:blank", "about:srcdoc"].contains(url.absoluteString) { return decisionHandler(.allow) } // srcdoc: the shop draft
        if action.navigationType == .linkActivated, action.sourceFrame.isMainFrame { openOutside(url) } // not from the humanoid's frame
        decisionHandler(.cancel)
    }

    /// iOS ends the page when the phone runs short of memory: start it again instead of showing nothing.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        bridge?.reset()
        webView.load(URLRequest(url: Self.home))
    }

    private func openOutside(_ url: URL) {
        guard ["https", "http", "mailto"].contains(url.scheme ?? "") else { return }
        UIApplication.shared.open(url)
    }
}

extension WebHostController: WKUIDelegate {
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if action.sourceFrame.isMainFrame, let url = action.request.url { openOutside(url) }
        return nil
    }

    /// iOS has already asked you for the camera; the page doesn't ask a second time.
    func webView(_ webView: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping @MainActor (WKPermissionDecision) -> Void) {
        decisionHandler(isOurs(origin) && frame.isMainFrame ? .grant : .deny)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: NSLocalizedString("cancel", comment: ""), style: .cancel) { _ in completionHandler(false) })
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler(true) })
        guard presentedViewController == nil else { return completionHandler(false) }
        present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        guard presentedViewController == nil else { return completionHandler() }
        present(alert, animated: true)
    }
}
