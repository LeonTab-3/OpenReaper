import Foundation

/// The page's end of a stream, sent as "__CHANNEL__:42" (@tauri-apps/api, Channel).
public struct ChannelID: Decodable, Equatable {
    public let value: UInt32
    public init(_ value: UInt32) { self.value = value }

    public init(from decoder: Decoder) throws {
        let box = try decoder.singleValueContainer()
        let text = try box.decode(String.self)
        let prefix = "__CHANNEL__:"
        guard text.hasPrefix(prefix), let id = UInt32(text.dropFirst(prefix.count)) else {
            throw DecodingError.dataCorruptedError(in: box, debugDescription: "Not a channel")
        }
        value = id
    }

    public func script(index: Int, message: [String: Any]) -> String { call(["index": index, "message": message]) }
    /// Tells the page that nothing more comes, so it can forget the channel.
    public func closing(index: Int) -> String { call(["index": index, "end": true]) }

    private func call(_ payload: [String: Any]) -> String {
        let data = (try? JSONSerialization.data(withJSONObject: payload, options: [.sortedKeys, .withoutEscapingSlashes])) ?? Data("{}".utf8)
        return "window.__TAURI_INTERNALS__.runCallback(\(value),\(String(decoding: data, as: UTF8.self)))"
    }
}
