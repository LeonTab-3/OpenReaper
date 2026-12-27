import UIKit
import ReaperCore
import WebKit

/// Shows a project's page as a browser would. It has its own web view: this code reaches nothing of Reaper, only its own folder.
final class ProjectPreview: UIViewController, WKNavigationDelegate, WKUIDelegate {
    private let folder: URL
    private let start: URL
    private lazy var page: WKWebView = {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.allowsInlineMediaPlayback = true
        return WKWebView(frame: .zero, configuration: config)
    }()

    @MainActor static func show(_ folder: URL, over view: UIView?) throws {
        let start = folder.appendingPathComponent("index.html")
        guard FileManager.default.fileExists(atPath: start.path) else { throw Refusal("No page") }
        guard var top = view?.window?.rootViewController else { throw Refusal("Not on screen") }
        while let next = top.presentedViewController { top = next }
        let shown = UINavigationController(rootViewController: ProjectPreview(folder: folder, start: start))
        shown.modalPresentationStyle = .fullScreen
        top.present(shown, animated: true)
    }

    private init(folder: URL, start: URL) {
        self.folder = folder
        self.start = start
        super.init(nibName: nil, bundle: nil)
    }

    required init?(coder: NSCoder) { nil }

    override func viewDidLoad() {
        super.viewDidLoad()
        title = folder.lastPathComponent
        view.backgroundColor = .systemBackground
        page.navigationDelegate = self
        page.uiDelegate = self
        page.frame = view.bounds
        page.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(page)
        navigationItem.leftBarButtonItem = UIBarButtonItem(systemItem: .close, primaryAction: UIAction { [weak self] _ in self?.dismiss(animated: true) })
        navigationItem.rightBarButtonItem = UIBarButtonItem(systemItem: .refresh, primaryAction: UIAction { [weak self] _ in self?.load() })
        load()
    }

    private func load() { page.loadFileURL(start, allowingReadAccessTo: folder) }

    /// Links you tap open in Safari. The code itself can't lead you anywhere.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { return decisionHandler(.cancel) }
        if url.isFileURL || url.scheme == "about" || action.targetFrame?.isMainFrame == false { return decisionHandler(.allow) }
        if action.navigationType == .linkActivated, ["https", "http", "mailto", "tel"].contains(url.scheme ?? "") { UIApplication.shared.open(url) }
        decisionHandler(.cancel)
    }

    // Games like to use these three.
    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor () -> Void) {
        ask(message, cancel: false, input: nil) { _ in completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (Bool) -> Void) {
        ask(message, cancel: true, input: nil) { completionHandler($0 != nil) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping @MainActor (String?) -> Void) {
        ask(prompt, cancel: true, input: defaultText ?? "") { completionHandler($0) }
    }

    private func ask(_ message: String, cancel: Bool, input: String?, _ done: @escaping (String?) -> Void) {
        guard presentedViewController == nil, viewIfLoaded?.window != nil else { return done(nil) } // WebKit insists on an answer
        let box = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        if let input { box.addTextField { $0.text = input } }
        if cancel { box.addAction(UIAlertAction(title: "Abbrechen", style: .cancel) { _ in done(nil) }) }
        box.addAction(UIAlertAction(title: "OK", style: .default) { [weak box] _ in done(box?.textFields?.first?.text ?? "") })
        present(box, animated: true)
    }
}
