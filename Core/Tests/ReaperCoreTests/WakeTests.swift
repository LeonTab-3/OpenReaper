import XCTest
@testable import ReaperCore

final class WakeTests: XCTestCase {
    private let step = 0.023

    private func opens(_ gate: inout SpeechGate, _ level: Float, for seconds: Double) -> Bool {
        (0..<Int(seconds / step)).map { _ in gate.opens(level: level, seconds: step) }.contains(true)
    }

    func testOpensWhenSomebodyTalks() {
        var gate = SpeechGate()
        XCTAssertFalse(opens(&gate, 0.003, for: 5))
        XCTAssert(opens(&gate, 0.05, for: 0.3))
    }

    func testStaysClosedForAClickAndASteadyNoise() {
        var gate = SpeechGate()
        _ = opens(&gate, 0.003, for: 3)
        XCTAssertFalse(opens(&gate, 0.3, for: 0.07))
        _ = opens(&gate, 0.03, for: 30) // a fan starts: at first it may sound like something
        XCTAssertFalse(opens(&gate, 0.03, for: 60))
        XCTAssert(opens(&gate, 0.15, for: 0.4), "Talking over the fan must still work")
    }

    func testNonsenseIsNotSpeech() {
        var gate = SpeechGate()
        XCTAssertFalse(gate.opens(level: .nan, seconds: 1))
        XCTAssertFalse(gate.opens(level: 1, seconds: 0))
    }

    func testKnowsWhenItIsCalled() {
        XCTAssertEqual(WakeRules.called("Ähm Hey Reaper, mach das Licht an"), "Reaper, mach das Licht an")
        XCTAssertEqual(WakeRules.called("okay jarvis"), "jarvis")
        XCTAssertEqual(WakeRules.called("Dschawis wie spät ist es"), "Dschawis wie spät ist es")
        XCTAssertEqual(WakeRules.called("Hey Rieger wie spät ist es"), "Reaper wie spät ist es")
        XCTAssertEqual(WakeRules.called("Wie spät ist es, Reaper?"), "Reaper, Wie spät ist es?")
        XCTAssertEqual(WakeRules.called("Hey Reaper?"), "Reaper?")
        XCTAssertEqual(WakeRules.best(of: ["Sieber mach Licht an", "Reaper mach Licht an"]), "Reaper mach Licht an")
        XCTAssertEqual(WakeRules.best(of: ["Guten Morgen", "Guter Morgen"]), "Guten Morgen")
        XCTAssertEqual(WakeRules.best(of: []), "")
        for other in ["", "Hallo Peter", "Hey Dieter komm her", "Der Rieger kommt", "Das ist ultra gut", "Der Ultraschall", "Neutronen"] { XCTAssertNil(WakeRules.called(other), other) }
    }
}
