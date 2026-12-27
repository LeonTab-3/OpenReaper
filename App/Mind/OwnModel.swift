import UIKit
import UniformTypeIdentifiers
import ReaperCore

/// A model file of yours (GGUF) that thinks in the place of Gemma. It stays on the phone.
@MainActor
enum OwnModel {
    private static let nameKey = "mind.own.name"
    private static let fileKey = "mind.own.file"
    private static let folder = URL.applicationSupportDirectory.appendingPathComponent("OwnMind", isDirectory: true)
    private static var asking: Asking?

    static var name: String { file == nil ? "" : UserDefaults.standard.string(forKey: nameKey) ?? "" }
    static var file: URL? {
        guard let kept = UserDefaults.standard.string(forKey: fileKey) else { return nil }
        let at = folder.appendingPathComponent(kept)
        return FileManager.default.fileExists(atPath: at.path) ? at : nil
    }

    /// Lets you pick a file and tries it. False when you picked none.
    static func pick(over view: UIView?, mind: Mind) async throws -> Bool {
        guard let picked = try await choose(over: view) else { return false }
        defer { try? FileManager.default.removeItem(at: picked) } // iOS made this copy for Reaper
        let name = picked.lastPathComponent
        try check(picked, name)
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        var place = folder
        var notInBackup = URLResourceValues()
        notInBackup.isExcludedFromBackup = true
        try place.setResourceValues(notInBackup)
        let new = folder.appendingPathComponent("\(UUID().uuidString).gguf")
        try FileManager.default.moveItem(at: picked, to: new)
        if let trouble = await mind.trouble(with: new) {
            mind.forget()
            try? FileManager.default.removeItem(at: new)
            throw Refusal(trouble)
        }
        remove()
        UserDefaults.standard.set(new.lastPathComponent, forKey: fileKey)
        UserDefaults.standard.set(String(name.dropLast(5).prefix(60)), forKey: nameKey)
        return true
    }

    /// Gemma thinks again.
    static func remove() {
        if let file { try? FileManager.default.removeItem(at: file) }
        UserDefaults.standard.removeObject(forKey: fileKey)
        UserDefaults.standard.removeObject(forKey: nameKey)
    }

    private static func check(_ file: URL, _ name: String) throws {
        let handle = try FileHandle(forReadingFrom: file)
        defer { try? handle.close() }
        let start = try handle.read(upToCount: 4) ?? Data()
        let bytes = Int64((try? file.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0)
        do { try MindRules.check(own: name, start: start, bytes: bytes, memory: ProcessInfo.processInfo.physicalMemory) } catch MindRules.Unfit.tooBig {
            throw Refusal("This model is too big for the memory of this phone.")
        } catch MindRules.Unfit.eyesOnly { throw Refusal("This file only holds the eyes of a model. Pick the big one.") } catch { throw Refusal("This is no model file. It has to end in .gguf.") }
    }

    // MARK: Asking which file
    private final class Asking: NSObject, UIDocumentPickerDelegate {
        private var done: CheckedContinuation<URL?, Never>?
        init(_ done: CheckedContinuation<URL?, Never>) { self.done = done }
        func finish(_ file: URL?) {
            done?.resume(returning: file)
            done = nil
        }
        func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) { finish(urls.first) }
        func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finish(nil) }
    }

    private static func choose(over view: UIView?) async throws -> URL? {
        guard var top = view?.window?.rootViewController else { throw Refusal("Not on screen") }
        while let next = top.presentedViewController { top = next }
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: [UTType(filenameExtension: "gguf") ?? .data, .data], asCopy: true)
        asking?.finish(nil)
        return await withCheckedContinuation { done in
            let one = Asking(done)
            asking = one
            picker.delegate = one
            top.present(picker, animated: true)
        }
    }
}
