import CryptoKit
import Foundation
import Network
import ReaperCore

/// Gets the AI's files onto the phone: over Wi-Fi, in parts, and also while Reaper is closed.
@MainActor
final class MindFiles: NSObject {
    static let shared = MindFiles()
    private static let session = "com.ultron.phone.ios.mind"
    private static let wantedKey = "mind.wanted"
    private static let mostTries = 8 // of parts that fail one after the other
    private static let spare: Int64 = 1_000_000_000 // stays free on the phone
    nonisolated private static let ok = 206 // "here is the part you asked for"

    enum State: String { case none, loading, waiting, checking, ready, failed }

    /// iOS wants to know when Reaper has dealt with what arrived while it was closed.
    var onSettled: (() -> Void)?

    private let files = MindFile.needed(memory: ProcessInfo.processInfo.physicalMemory)
    private let network = NWPathMonitor()
    private var isOnWifi = true
    private var tries = 0
    private var isChecking = false
    private var isFailed = false
    private var isAsking = false
    private lazy var loader: URLSession = {
        let setup = URLSessionConfiguration.background(withIdentifier: Self.session)
        setup.allowsExpensiveNetworkAccess = false // several gigabytes: never over the mobile network
        setup.allowsConstrainedNetworkAccess = false
        setup.sessionSendsLaunchEvents = true
        setup.httpMaximumConnectionsPerHost = 3
        return URLSession(configuration: setup, delegate: self, delegateQueue: nil)
    }()

    private var isWanted: Bool {
        get { UserDefaults.standard.bool(forKey: Self.wantedKey) }
        set { UserDefaults.standard.set(newValue, forKey: Self.wantedKey) }
    }

    override init() {
        super.init()
        network.pathUpdateHandler = { [weak self] path in
            let isGood = path.status == .satisfied && !path.isExpensive && !path.isConstrained
            Task { @MainActor in self?.isOnWifi = isGood }
        }
        network.start(queue: .global(qos: .utility))
    }

    // MARK: Where things are

    nonisolated private static let folder = URL.applicationSupportDirectory.appendingPathComponent("Mind", isDirectory: true)
    nonisolated private static func done(_ file: MindFile) -> URL { folder.appendingPathComponent("\(file.name).gguf") }
    nonisolated private static func growing(_ file: MindFile) -> URL { folder.appendingPathComponent("\(file.name).growing") }
    nonisolated private static func piece(_ file: MindFile, _ index: Int) -> URL { folder.appendingPathComponent(MindRules.label(file, index)) }
    nonisolated private static func length(_ url: URL) -> Int64 { (try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize).flatMap { $0 }.map(Int64.init) ?? 0 }
    private static func isDone(_ file: MindFile) -> Bool { length(done(file)) == file.bytes }

    var brain: URL? { OwnModel.file ?? (Self.isDone(.brain) ? Self.done(.brain) : nil) }
    var eyes: URL? { OwnModel.file == nil && files.contains(.eyes) && Self.isDone(.eyes) ? Self.done(.eyes) : nil }
    var isReady: Bool { files.allSatisfy(Self.isDone) }
    var bytes: Int64 { files.map(\.bytes).reduce(0, +) }

    // MARK: What the page asks for

    func status() async -> (state: State, done: Double) {
        if isReady { return (.ready, 1) }
        if isChecking { return (.checking, 1) }
        guard isWanted else { return (isFailed ? .failed : .none, 0) }
        let onTheWay = await loader.allTasks.filter { $0.state == .running }.map(\.countOfBytesReceived).reduce(0, +)
        let here = files.map { file in
            Self.isDone(file) ? file.bytes : (0..<file.parts).filter { Self.has(file, $0) }.map(file.size).reduce(0, +)
        }.reduce(0, +)
        return (isOnWifi ? .loading : .waiting, min(1, Double(here + onTheWay) / Double(bytes)))
    }

    func get() throws {
        guard !isReady else { return }
        let missing = bytes - files.filter(Self.isDone).map(\.bytes).reduce(0, +)
        let free = (try? URL.homeDirectory.resourceValues(forKeys: [.volumeAvailableCapacityForImportantUsageKey]).volumeAvailableCapacityForImportantUsage) ?? nil
        if !isWanted, let free, free < missing + Self.spare { throw Refusal("There isn’t enough free space on this phone.") }
        try FileManager.default.createDirectory(at: Self.folder, withIntermediateDirectories: true)
        var folder = Self.folder
        var notInBackup = URLResourceValues()
        notInBackup.isExcludedFromBackup = true
        try folder.setResourceValues(notInBackup)
        isWanted = true
        isFailed = false
        tries = 0
        goOn()
    }

    func delete() {
        isWanted = false
        isFailed = false
        loader.getAllTasks { $0.forEach { $0.cancel() } }
        try? FileManager.default.removeItem(at: Self.folder)
    }

    /// Picks up where it stopped. Called when Reaper starts, too.
    func goOn() {
        guard isWanted, !isReady, !isChecking, !isAsking else { return }
        isAsking = true
        Task {
            defer { isAsking = false }
            do { try await order() } catch { failedOnce() }
        }
    }

    // MARK: Loading

    /// Orders every part that is neither here nor on its way.
    private func order() async throws {
        let ordered = Set(await loader.allTasks.filter { $0.state == .running || $0.state == .suspended }.compactMap(\.taskDescription))
        var orderedAny = !ordered.isEmpty
        for file in files where !Self.isDone(file) {
            let missing = (0..<file.parts).filter { !Self.has(file, $0) && !ordered.contains(MindRules.label(file, $0)) }
            guard !missing.isEmpty else { continue }
            let address = try await Self.address(of: file)
            guard isWanted else { return }
            for index in missing {
                let range = file.range(index)
                var request = URLRequest(url: address)
                request.setValue("bytes=\(range.lowerBound)-\(range.upperBound)", forHTTPHeaderField: "Range")
                let task = loader.downloadTask(with: request)
                task.taskDescription = MindRules.label(file, index)
                task.countOfBytesClientExpectsToReceive = file.size(index)
                task.resume()
                orderedAny = true
            }
        }
        if !orderedAny { await finish() }
    }

    /// The shelf answers with the address of the file, which is good for about an hour.
    private static func address(of file: MindFile) async throws -> URL {
        struct Pass: Decodable { let token: String }
        guard let desk = MindRules.pass, let shelf = MindRules.address(of: file) else { throw Refusal("network") }
        let (data, _) = try await Web.session.data(from: desk)
        var request = URLRequest(url: shelf)
        request.setValue("Bearer \(try JSONDecoder().decode(Pass.self, from: data).token)", forHTTPHeaderField: "Authorization")
        let (_, response) = try await Web.session.data(for: request, delegate: NoRedirects())
        guard let place = (response as? HTTPURLResponse)?.value(forHTTPHeaderField: "Location"), let url = URL(string: place), url.scheme == "https" else { throw Refusal("network") }
        return url
    }

    nonisolated private static func has(_ file: MindFile, _ index: Int) -> Bool {
        index < file.whole(in: length(growing(file))) || length(piece(file, index)) == file.size(index)
    }

    private func arrived() {
        tries = 0
        goOn()
    }

    private func failedOnce() {
        guard isWanted else { return }
        tries += 1
        guard tries < Self.mostTries else {
            isWanted = false
            isFailed = true
            return
        }
        Task {
            try? await Task.sleep(for: .seconds(2 * tries))
            goOn()
        }
    }

    // MARK: Putting it together

    private func finish() async {
        isChecking = true
        defer { isChecking = false }
        for file in files where !Self.isDone(file) {
            let isGood = await Task.detached(priority: .utility) { () -> Bool in
                do { return try Self.join(file) } catch { return false }
            }.value
            guard isGood else {
                isWanted = false
                isFailed = true
                return
            }
        }
    }

    /// Part after part into one file, then its checksum. False: something else than the AI arrived, or the phone is full.
    nonisolated private static func join(_ file: MindFile) throws -> Bool {
        let target = growing(file)
        if !FileManager.default.fileExists(atPath: target.path) { FileManager.default.createFile(atPath: target.path, contents: nil) }
        let out = try FileHandle(forUpdating: target)
        defer { try? out.close() }
        let begun = file.whole(in: length(target))
        try out.truncate(atOffset: UInt64(min(Int64(begun) * file.size(0), file.bytes)))
        try out.seekToEnd()
        for index in begun..<file.parts {
            let part = piece(file, index)
            try read(part) { try out.write(contentsOf: $0) }
            try out.synchronize()
            try FileManager.default.removeItem(at: part)
        }
        var sum = SHA256()
        try read(target) { sum.update(data: $0) }
        guard sum.finalize().map({ String(format: "%02x", $0) }).joined() == file.sha256 else {
            try? FileManager.default.removeItem(at: target)
            return false
        }
        try FileManager.default.moveItem(at: target, to: done(file))
        return true
    }

    nonisolated private static func read(_ url: URL, _ use: (Data) throws -> Void) throws {
        let handle = try FileHandle(forReadingFrom: url)
        defer { try? handle.close() }
        var isMore = true
        while isMore {
            isMore = try autoreleasepool {
                guard let data = try handle.read(upToCount: 8_000_000), !data.isEmpty else { return false }
                try use(data)
                return true
            }
        }
    }
}

extension MindFiles: URLSessionDownloadDelegate {
    nonisolated func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask, didFinishDownloadingTo location: URL) {
        guard let part = MindRules.part(downloadTask.taskDescription), (downloadTask.response as? HTTPURLResponse)?.statusCode == Self.ok,
              Self.length(location) == part.file.size(part.index) else { return }
        // Now or never: iOS deletes the file when this returns.
        let target = Self.piece(part.file, part.index)
        try? FileManager.default.removeItem(at: target)
        try? FileManager.default.moveItem(at: location, to: target)
    }

    nonisolated func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
        guard let part = MindRules.part(task.taskDescription) else { return }
        let isHere = Self.has(part.file, part.index)
        Task { @MainActor in isHere ? self.arrived() : self.failedOnce() }
    }

    nonisolated func urlSessionDidFinishEvents(forBackgroundURLSession session: URLSession) {
        Task { @MainActor in
            self.onSettled?()
            self.onSettled = nil
        }
    }

    /// Reaper was closed and is needed again: takes over what iOS loaded meanwhile.
    func wake() {
        _ = loader
        goOn()
    }
}
