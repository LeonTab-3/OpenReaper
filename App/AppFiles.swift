import Foundation
import ReaperCore
import WebKit

/// Hands the page its files from inside the app.
final class AppFiles: NSObject, WKURLSchemeHandler {
    /// Same rules as the Android app (tauri.conf.json): code comes from the app, and for the humanoid from one pinned three.js.
    private static let policy = [
        "default-src 'self'", "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net/npm/three@0.170.0/",
        "style-src 'self' 'unsafe-inline'", "connect-src 'self' https:", "img-src 'self' data: blob:",
        "font-src 'self' data:", "media-src 'self' blob:", "frame-src 'self'",
    ].joined(separator: "; ")

    private let folder = Bundle.main.resourceURL?.appendingPathComponent("web", isDirectory: true)

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, let folder, let path = WebFiles.relativePath(url.path),
              let data = try? Data(contentsOf: folder.appendingPathComponent(path), options: .mappedIfSafe) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let type = WebFiles.mimeType(path)
        var headers = [
            "Content-Type": type.hasPrefix("text/") ? "\(type); charset=utf-8" : type,
            "Content-Length": "\(data.count)",
            "X-Content-Type-Options": "nosniff",
        ]
        if type == "text/html" { headers["Content-Security-Policy"] = Self.policy }
        guard let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers) else {
            return task.didFailWithError(URLError(.badServerResponse))
        }
        task.didReceive(response)
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {} // everything was sent in start
}
