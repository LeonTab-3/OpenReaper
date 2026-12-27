import XCTest
@testable import ReaperCore

final class MindTests: XCTestCase {
    func testThePartsAreTheWholeFile() {
        for file in [MindFile.brain, .eyes] {
            var next: Int64 = 0
            for index in 0..<file.parts {
                let range = file.range(index)
                XCTAssertEqual(range.lowerBound, next)
                XCTAssertEqual(file.size(index), range.upperBound - range.lowerBound + 1)
                next = range.upperBound + 1
            }
            XCTAssertEqual(next, file.bytes)
        }
    }

    func testATornPartIsLoadedAgain() {
        let file = MindFile.brain
        XCTAssertEqual(file.whole(in: 0), 0)
        XCTAssertEqual(file.whole(in: MindFile.part - 1), 0)
        XCTAssertEqual(file.whole(in: MindFile.part * 2 + 5), 2)
        XCTAssertEqual(file.whole(in: file.bytes - 1), file.parts - 1)
        XCTAssertEqual(file.whole(in: file.bytes), file.parts)
    }

    func testOnlyBigPhonesGetTheEyes() {
        XCTAssertEqual(MindFile.needed(memory: 7_900_000_000), [.brain, .eyes])
        XCTAssertEqual(MindFile.needed(memory: 5_900_000_000), [.brain])
        XCTAssert(MindRules.isLow(memory: 3_900_000_000))
        XCTAssertFalse(MindRules.isLow(memory: 5_600_000_000))
    }

    func testLabelsComeBack() {
        XCTAssertEqual(MindRules.part(MindRules.label(.eyes, 3))?.file, .eyes)
        XCTAssertEqual(MindRules.part("eyes-3")?.index, 3)
        for bad in [nil, "", "eyes", "eyes-99", "eyes--1", "../x-1", "brain-a"] as [String?] { XCTAssertNil(MindRules.part(bad)) }
    }

    func testAddresses() {
        XCTAssertEqual(MindRules.pass?.host, "auth.docker.io")
        XCTAssertEqual(MindRules.address(of: .brain)?.absoluteString, "https://registry-1.docker.io/v2/ai/gemma4/blobs/sha256:e531007218dfab990486a5de7676a6932d6ea8dea233d1f698d7c21cf8a16889")
    }
}
