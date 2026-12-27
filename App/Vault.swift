import Foundation
import Security

/// Your AI keys and the PC's pairing key, in the iPhone's Keychain: encrypted, and never in a backup for another phone.
enum Vault {
    private static let item: [CFString: Any] = [
        kSecClass: kSecClassGenericPassword,
        kSecAttrService: "com.ultron.phone.vault",
        kSecAttrAccount: "keys",
    ]

    static func read() throws -> String {
        var found: CFTypeRef?
        let query = item.merging([kSecReturnData: true, kSecMatchLimit: kSecMatchLimitOne]) { $1 }
        let status = SecItemCopyMatching(query as CFDictionary, &found)
        if status == errSecItemNotFound { return "" }
        guard status == errSecSuccess, let data = found as? Data else { throw Refusal("Keychain \(status)") }
        return String(decoding: data, as: UTF8.self)
    }

    static func write(_ text: String) throws {
        if text.isEmpty { return try check(SecItemDelete(item as CFDictionary), alsoFine: errSecItemNotFound) }
        let value: [CFString: Any] = [kSecValueData: Data(text.utf8), kSecAttrAccessible: kSecAttrAccessibleWhenUnlockedThisDeviceOnly]
        let status = SecItemUpdate(item as CFDictionary, value as CFDictionary)
        if status == errSecItemNotFound { return try check(SecItemAdd(item.merging(value) { $1 } as CFDictionary, nil)) }
        try check(status)
    }

    private static func check(_ status: OSStatus, alsoFine: OSStatus = errSecSuccess) throws {
        guard status == errSecSuccess || status == alsoFine else { throw Refusal("Keychain \(status)") }
    }
}
