import UIKit
import ReaperCore

/// iOS's share sheet with a text file the page made: save it to Files, or send it to someone.
@MainActor
enum Sharer {
    private static let largest = 1_000_000

    static func share(name: String, text: String, over view: UIView?) throws {
        guard let name = SharedFile.name(name), text.utf8.count <= largest else { throw Refusal("Bad file") }
        let file = FileManager.default.temporaryDirectory.appendingPathComponent(name)
        try Data(text.utf8).write(to: file, options: .atomic)
        try show(file, over: view)
    }

    /// A file that came with the app.
    static func share(copyOf file: URL, over view: UIView?) throws {
        let copy = FileManager.default.temporaryDirectory.appendingPathComponent(file.lastPathComponent)
        try Data(contentsOf: file).write(to: copy, options: .atomic)
        try show(copy, over: view)
    }

    private static func show(_ file: URL, over view: UIView?) throws {
        guard let view, var top = view.window?.rootViewController else { throw Refusal("Not on screen") }
        while let next = top.presentedViewController { top = next }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: file) }
        // The iPad shows it as a bubble and needs to know where: the buttons are at the bottom right.
        sheet.popoverPresentationController?.sourceView = view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.maxX - 90, y: view.bounds.maxY - 60, width: 1, height: 1)
        top.present(sheet, animated: true)
    }
}
