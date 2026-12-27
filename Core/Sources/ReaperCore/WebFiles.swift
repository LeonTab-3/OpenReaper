import Foundation

/// Reaper's interface ships inside the app. This turns an address into one of its files, and nothing else.
public enum WebFiles {
    public static func relativePath(_ path: String) -> String? {
        let parts = path.split(separator: "/").map(String.init)
        guard !parts.contains(where: { $0 == ".." || $0 == "." }) else { return nil }
        guard let last = parts.last, last.contains(".") else { return "index.html" } // a page of the app, not a file
        return parts.joined(separator: "/")
    }

    private static let types = [
        "html": "text/html", "js": "text/javascript", "mjs": "text/javascript", "css": "text/css", "json": "application/json",
        "webmanifest": "application/manifest+json", "svg": "image/svg+xml", "png": "image/png", "ico": "image/x-icon", "webp": "image/webp",
        "woff2": "font/woff2", "woff": "font/woff", "ttf": "font/ttf", "wasm": "application/wasm",
    ]
    public static func mimeType(_ file: String) -> String {
        types[(file as NSString).pathExtension.lowercased()] ?? "application/octet-stream"
    }
}
