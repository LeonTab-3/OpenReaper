import Foundation

/// What Reaper's own shortcut understands (Shortcut/make.py).
public struct HandOrder: Codable, Equatable, Sendable {
    public struct Step: Codable, Equatable, Sendable {
        public var `do`: String
        public var to: String?
        public var text: String?
    }

    public let code: String
    public let steps: [Step]

    private static let switches = [
        "WLAN": "wifi", "Bluetooth": "bluetooth", "Flugmodus": "airplane", "Mobile Daten": "cellular", "Hotspot": "hotspot",
        "Nicht stören": "quiet", "Stromsparmodus": "lowpower", "Dunkelmodus": "dark", "Sprachsteuerung": "voicecontrol",
        "Drehsperre": "rotation", "Night Shift": "nightshift", "True Tone": "truetone",
    ]

    /// Changes nothing: only shows that the shortcut is there.
    public static func test(code: String) -> HandOrder { HandOrder(code: code, steps: []) }
    public static func media(_ what: String, code: String) -> HandOrder { HandOrder(code: code, steps: [Step(do: "media-\(what)")]) }
    public static func lock(code: String) -> HandOrder { HandOrder(code: code, steps: [Step(do: "lock")]) }
    public static func message(_ text: String, to number: String, whatsapp: Bool = false, code: String) -> HandOrder {
        HandOrder(code: code, steps: [Step(do: whatsapp ? "whatsapp" : "message", to: number, text: text)])
    }

    public static func call(_ number: String, code: String) -> HandOrder { HandOrder(code: code, steps: [Step(do: "call", to: number)]) }

    /// "WLAN aus", "Bluetooth an"; nil when one of them is unknown.
    public static func switches(_ names: [String], code: String) -> HandOrder? {
        let steps = names.compactMap { name -> Step? in
            for (suffix, state) in [(" an", "on"), (" aus", "off")] where name.hasSuffix(suffix) {
                return switches[String(name.dropLast(suffix.count))].map { Step(do: "\($0)-\(state)") }
            }
            return nil
        }
        return steps.count == names.count && !steps.isEmpty ? HandOrder(code: code, steps: steps) : nil
    }

    public var json: String? {
        let encoder = JSONEncoder()
        encoder.outputFormatting = .sortedKeys
        return (try? encoder.encode(self)).flatMap { String(data: $0, encoding: .utf8) }
    }

    /// The shortcut takes only codes that start like this.
    public static func newCode() -> String {
        "U-" + String((0..<12).map { _ in "ABCDEFGHJKLMNPQRSTUVWXYZ23456789".randomElement() ?? "X" })
    }
}
