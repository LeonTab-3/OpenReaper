import Foundation

/// The files of the AI that runs on the phone (Google's Gemma 4 E2B). They are too big for the app itself,
/// so the phone gets them once, in parts: a lost connection costs one part, not everything.
public struct MindFile: Equatable, Sendable {
    static let part: Int64 = 200_000_000

    public let name: String
    public let bytes: Int64
    public let sha256: String

    public static let brain = MindFile(name: "brain", bytes: 2_620_370_976, sha256: "e531007218dfab990486a5de7676a6932d6ea8dea233d1f698d7c21cf8a16889")
    /// Lets it understand pictures.
    public static let eyes = MindFile(name: "eyes", bytes: 985_654_080, sha256: "13c8966d1635d02e6727f27402880614906fa291850c07feda18dbcddf2291b6")

    public static func needed(memory: UInt64) -> [MindFile] { MindRules.canSee(memory: memory) ? [brain, eyes] : [brain] }
    public static func named(_ name: String) -> MindFile? { [brain, eyes].first { $0.name == name } }

    public var parts: Int { Int((bytes + Self.part - 1) / Self.part) }

    /// The bytes of one part, first and last included.
    public func range(_ index: Int) -> ClosedRange<Int64> {
        let start = Int64(index) * Self.part
        return start...min(start + Self.part, bytes) - 1
    }

    public func size(_ index: Int) -> Int64 { Int64(range(index).count) }

    /// How many whole parts a file of this length already holds. An app that was closed while writing leaves a torn one.
    public func whole(in length: Int64) -> Int { length >= bytes ? parts : Int(max(0, length) / Self.part) }
}

public enum MindRules {
    private static let gigabyte = 1_000_000_000.0
    /// Loading the AI with less room than this would make iOS close the app.
    public static let roomToThink = 500_000_000
    public static let roomToSee = 1_400_000_000

    /// iPhones report a bit less memory than Apple's data sheet says: 8 GB are about 7.5.
    public static func canSee(memory: UInt64) -> Bool { Double(memory) > 7 * gigabyte }
    public static func isLow(memory: UInt64) -> Bool { Double(memory) < 5.2 * gigabyte }

    public enum Unfit: Error, Equatable { case noModel, eyesOnly, tooBig }
    /// May this file of yours be loaded? `start` is how it begins.
    public static func check(own name: String, start: Data, bytes: Int64, memory: UInt64) throws {
        guard start.starts(with: Data("GGUF".utf8)) else { throw Unfit.noModel }
        if name.lowercased().contains("mmproj") { throw Unfit.eyesOnly }
        if Double(bytes) > Double(memory) * 0.6 { throw Unfit.tooBig }
    }

    // Docker Hub hands out the files by their checksum, to anyone, without an account.
    private static let shelf = "ai/gemma4"
    public static let pass = URL(string: "https://auth.docker.io/token?service=registry.docker.io&scope=repository:\(shelf):pull")
    public static func address(of file: MindFile) -> URL? { URL(string: "https://registry-1.docker.io/v2/\(shelf)/blobs/sha256:\(file.sha256)") }

    /// "eyes-3" and back: what a part is called while it is on its way.
    public static func label(_ file: MindFile, _ index: Int) -> String { "\(file.name)-\(index)" }
    public static func part(_ label: String?) -> (file: MindFile, index: Int)? {
        let words = (label ?? "").split(separator: "-", omittingEmptySubsequences: false)
        guard words.count == 2, let file = MindFile.named(String(words[0])), let index = Int(words[1]), (0..<file.parts).contains(index) else { return nil }
        return (file, index)
    }
}
