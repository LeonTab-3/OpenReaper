#if DEBUG
import OSLog
import WebKit

/// Test builds only: the page's errors go to the phone's log, where scripts/run-simulator.sh looks for them.
final class PageErrors: NSObject, WKScriptMessageHandler {
    private static let log = Logger(subsystem: "com.ultron.phone.ios", category: "page")
    private static let source = """
    addEventListener('error', (e) => window.webkit.messageHandlers.pageErrors.postMessage(`${e.message} ${e.filename}:${e.lineno}`));
    addEventListener('unhandledrejection', (e) => window.webkit.messageHandlers.pageErrors.postMessage(`unhandled: ${e.reason?.stack || e.reason}`));
    """

    static func watch(_ controller: WKUserContentController) {
        controller.add(PageErrors(), name: "pageErrors")
        controller.addUserScript(WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }

    /// No error, but worth checking.
    static func note(_ text: String) { log.notice("NOTE \(text, privacy: .public)") }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        Self.log.error("PAGE ERROR \(String(describing: message.body), privacy: .public)")
    }
}
#endif
