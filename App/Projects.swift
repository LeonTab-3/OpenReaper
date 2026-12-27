import UIKit
import ReaperCore

/// What Reaper builds for you: one folder each, in the Files app under "OpenReaper", with its code and pictures.
@MainActor
enum Projects {
    private struct File: Codable {
        let path: String
        var text: String?
        var data: String? // a picture, in base64
    }
    private struct Save: Decodable {
        let project: String
        let files: [File]
        let isNew: Bool
    }
    private struct Which: Decodable { let project: String }

    private static let most = 40
    private static let largest = 8_000_000 // bytes a file
    private static let longestText = 200_000 // bytes the page gets to read
    private static var root: URL { URL.documentsDirectory.appendingPathComponent("Projekte", isDirectory: true) }

    static func act(_ command: String, _ args: Data, over view: UIView?) async throws -> [String: Any]? {
        if command == "projectlist" { return ["projects": list()] }
        if command == "projectsave" { return ["project": try save(try JSONDecoder().decode(Save.self, from: args))] }
        let folder = try known(try JSONDecoder().decode(Which.self, from: args).project)
        switch command {
        case "projectread": return ["files": texts(in: folder)]
        case "projectdelete": try FileManager.default.removeItem(at: folder)
        case "projectshow": try ProjectPreview.show(folder, over: view)
        case "projectshare": try zip(folder, over: view)
        default: throw Refusal("Unknown command")
        }
        return nil
    }

    // MARK: Writing
    private static func save(_ order: Save) throws -> String {
        guard let asked = ProjectPath.project(order.project), (1...most).contains(order.files.count) else { throw Refusal("Bad project") }
        // Everything is checked before the first file is written.
        let files = try order.files.map { file -> (String, Data) in
            guard let path = ProjectPath.file(file.path), let data = content(file, path), data.count <= largest else { throw Refusal("Bad file") }
            return (path, data)
        }
        let name = order.isNew ? free(asked) : asked
        let folder = root.appendingPathComponent(name, isDirectory: true)
        for (path, data) in files {
            let target = folder.appendingPathComponent(path)
            try FileManager.default.createDirectory(at: target.deletingLastPathComponent(), withIntermediateDirectories: true)
            try data.write(to: target, options: .atomic)
        }
        return name
    }

    private static func content(_ file: File, _ path: String) -> Data? {
        ProjectPath.isPicture(path) ? file.data.flatMap { Data(base64Encoded: $0) }.flatMap { UIImage(data: $0) == nil ? nil : $0 } : file.text.map { Data($0.utf8) }
    }

    /// "Hunde", then "Hunde 2": a new project never writes over an old one.
    private static func free(_ name: String) -> String {
        let names = [name] + (2...999).map { "\(name) \($0)" }
        return names.first { !FileManager.default.fileExists(atPath: root.appendingPathComponent($0).path) } ?? "\(name) \(Int(Date().timeIntervalSince1970))"
    }

    // MARK: Reading
    private static func known(_ name: String) throws -> URL {
        // A folder you renamed in Files counts too, so the name is only compared, never used as a path.
        guard let folder = folders().first(where: { $0.lastPathComponent == name }) else { throw Refusal("No such project") }
        return folder
    }

    private static func folders() -> [URL] {
        let all = (try? FileManager.default.contentsOfDirectory(at: root, includingPropertiesForKeys: [.isDirectoryKey], options: .skipsHiddenFiles)) ?? []
        return all.filter { (try? $0.resourceValues(forKeys: [.isDirectoryKey]).isDirectory) == true }
    }

    private static func paths(in folder: URL) -> [(path: String, changed: Date)] {
        let base = folder.standardizedFileURL.resolvingSymlinksInPath().path + "/"
        let walk = FileManager.default.enumerator(at: folder, includingPropertiesForKeys: [.contentModificationDateKey], options: .skipsHiddenFiles)
        var found: [(String, Date)] = []
        while let file = walk?.nextObject() as? URL, found.count < 200 {
            let whole = file.standardizedFileURL.resolvingSymlinksInPath().path
            guard whole.hasPrefix(base), let path = ProjectPath.file(String(whole.dropFirst(base.count))) else { continue }
            found.append((path, (try? file.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate) ?? .distantPast))
        }
        return found.sorted { $0.0 < $1.0 }
    }

    /// Newest first.
    private static func list() -> [[String: Any]] {
        folders().map { folder in (folder.lastPathComponent, paths(in: folder)) }
            .sorted { ($0.1.map(\.changed).max() ?? .distantPast) > ($1.1.map(\.changed).max() ?? .distantPast) }
            .map { ["name": $0.0, "files": $0.1.map(\.path)] }
    }

    private static func texts(in folder: URL) -> [[String: Any]] {
        paths(in: folder).filter { !ProjectPath.isPicture($0.path) }.compactMap { file in
            guard let data = try? Data(contentsOf: folder.appendingPathComponent(file.path)), data.count <= longestText, let text = String(data: data, encoding: .utf8) else { return nil }
            return ["path": file.path, "text": text]
        }
    }

    // MARK: Giving it away
    /// iOS packs a folder into a zip by itself when it is about to be uploaded.
    private static func zip(_ folder: URL, over view: UIView?) throws {
        var trouble: NSError?
        var result: Result<Void, Error> = .failure(Refusal("No zip"))
        NSFileCoordinator().coordinate(readingItemAt: folder, options: .forUploading, error: &trouble) { packed in
            result = Result { try Sharer.share(copyOf: packed, over: view) }
        }
        if let trouble { throw trouble }
        try result.get()
    }
}
