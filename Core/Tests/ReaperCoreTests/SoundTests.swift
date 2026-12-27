import XCTest
@testable import ReaperCore

final class SoundTests: XCTestCase {
    func testNoticesASentenceThatWasCutOff() {
        XCTAssert(SoundRules.isCut(after: 0.1, of: 2))
        XCTAssertFalse(SoundRules.isCut(after: 1.9, of: 2))
        XCTAssertFalse(SoundRules.isCut(after: 0, of: 0.3))
    }

    func testGoesOnALittleBeforeTheCut() {
        XCTAssertEqual(SoundRules.resume(after: 0.2, sampleRate: 1000), 0)
        XCTAssertEqual(SoundRules.resume(after: 1.4, sampleRate: 1000), 1000)
    }

    func testALongSentenceMayTakeLonger() { XCTAssertGreaterThan(SoundRules.longest("Ein langer Satz, Boss."), SoundRules.longest("Ja.")) }
}
