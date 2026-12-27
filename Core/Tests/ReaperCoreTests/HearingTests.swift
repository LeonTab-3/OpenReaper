#if canImport(CoreGraphics)
import CoreGraphics
#endif
import Foundation
import XCTest
@testable import ReaperCore

final class HearingTests: XCTestCase {
    func testAnswersQuicklyButLetsYouThink() {
        let whole = HearingRules.pause(after: "Wie wird das Wetter?")
        let words = HearingRules.pause(after: "Wie wird das Wetter")
        for half in ["Bau mir ein Business für", "Ich brauche Milch,", "Erinner mich um acht und"] {
            XCTAssertGreaterThan(HearingRules.pause(after: half), words, half)
        }
        XCTAssertLessThan(whole, words)
        XCTAssertLessThanOrEqual(words, .milliseconds(900))
        XCTAssertEqual(HearingRules.pause(after: ""), words)
    }

    func testKeepsWhatWasHeardWhenTheRecognizerStops() {
        XCTAssertEqual(HearingRules.after(code: 1101, heard: "Hallo", onDevice: true), .done)
    }

    func testSilenceIsNoError() {
        for code in [203, 209, 216, 301, 1110] {
            XCTAssertEqual(HearingRules.after(code: code, heard: "", onDevice: true), .done)
        }
    }

    func testTriesApplesServersOnceWhenThePhoneCannotDoItAlone() {
        XCTAssertEqual(HearingRules.after(code: 1101, heard: "", onDevice: true), .retryOnline)
        XCTAssertEqual(HearingRules.after(code: 1101, heard: "", onDevice: false), .failed("The speech recognizer stopped (1101)."))
    }

    func testSaysWhatToDoWhenDictationIsOff() {
        guard case let .failed(reason) = HearingRules.after(code: 201, heard: "", onDevice: false) else { return XCTFail("not an error") }
        XCTAssertTrue(reason.contains("Dictation"))
    }

    func testMakesRoomForADockedKeyboardOnly() {
        let screen = CGRect(x: 0, y: 0, width: 800, height: 1000)
        XCTAssertEqual(KeyboardRules.room(keyboard: CGRect(x: 0, y: 700, width: 800, height: 300), in: screen), 300)
        XCTAssertEqual(KeyboardRules.room(keyboard: CGRect(x: 0, y: 1000, width: 800, height: 300), in: screen), 0) // hidden
        XCTAssertEqual(KeyboardRules.room(keyboard: CGRect(x: 0, y: 400, width: 800, height: 300), in: screen), 0) // undocked
        XCTAssertEqual(KeyboardRules.room(keyboard: CGRect(x: 450, y: 700, width: 320, height: 300), in: screen), 0) // floating
    }
}
