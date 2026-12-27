import Foundation
import ReaperCore

/// Asks the cloud AIs you gave a key for. Several may answer at once: the page keeps the quickest.
@MainActor
final class Brain {
    private static let patience: TimeInterval = 30
    private var running: [UInt32: Task<Void, Error>] = [:]

    /// Stops one answer, or all of them.
    func stop(_ id: UInt32? = nil) {
        if let id { running[id]?.cancel() } else { running.values.forEach { $0.cancel() } }
    }

    /// Opens the connection while you still talk, so the question doesn't wait for it. Sends no key and no words.
    func warm(_ address: String) {
        guard let endpoint = CloudRules.endpoint(address) else { return }
        var request = URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 5)
        request.httpMethod = "HEAD"
        Task { _ = try? await Web.session.data(for: request, delegate: NoRedirects()) }
    }

    /// A stopped answer ends with "Stopped".
    func cloud(id: UInt32, url: String, key: String, body: String, onText: @escaping @MainActor (String) -> Void) async throws {
        guard let endpoint = CloudRules.endpoint(url) else { throw Refusal("Not an AI service Reaper knows") }
        var request = URLRequest(url: endpoint, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: Self.patience)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
        request.httpBody = Data(body.utf8)
        let task = Task { try await Self.read(request, onText) }
        running[id] = task
        defer { running[id] = nil }
        do { try await task.value } catch is CancellationError { throw Refusal("Stopped") }
    }

    private static func read(_ request: URLRequest, _ onText: @MainActor (String) -> Void) async throws {
        do {
            let (bytes, response) = try await Web.session.bytes(for: request, delegate: NoRedirects())
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard status == 200 else { throw Refusal("\(status)") } // frontend/src/lib/brain.ts puts it into words
            for try await line in bytes.lines where !line.isEmpty { onText(line) }
        } catch let error as URLError {
            if error.code == .cancelled { throw CancellationError() }
            throw Refusal(error.code == .timedOut ? "Timeout" : "network")
        }
    }
}

enum Web {
    /// Keeps nothing on the phone: no cookies, no cache.
    static let session = URLSession(configuration: .ephemeral)
}

/// Your key and your question go to the address they were meant for and nowhere else.
final class NoRedirects: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest) async -> URLRequest? { nil }
}

/// A search page or news feed for frontend/src/lib/skills.ts.
enum Lookups {
    private static let longestPage = 400_000
    private static let agent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1"

    static func page(kind: String, query: String) async throws -> String {
        guard let url = LookupRules.url(kind: kind, query: query, region: Locale.current.region?.identifier) else { throw Refusal("Unknown lookup") }
        var request = URLRequest(url: url, timeoutInterval: 8)
        request.setValue(agent, forHTTPHeaderField: "User-Agent")
        do {
            let (data, response) = try await Web.session.data(for: request, delegate: NoRedirects())
            guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw Refusal("lookup failed") }
            return String(decoding: data.prefix(longestPage), as: UTF8.self)
        } catch is URLError { throw Refusal("lookup failed") }
    }
}
