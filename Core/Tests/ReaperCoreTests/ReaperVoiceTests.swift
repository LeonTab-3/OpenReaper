import XCTest
@testable import ReaperCore

final class ReaperVoiceTests: XCTestCase {
    private let rate = 22_050.0

    private func tone(_ frequency: Double, seconds: Double) -> [Float] {
        (0..<Int(rate * seconds)).map { Float(0.4 * sin(2 * .pi * frequency * Double($0) / rate)) }
    }

    /// How strong one frequency is in a sound.
    private func strength(_ frequency: Double, in sound: ArraySlice<Float>) -> Double {
        var real = 0.0, imaginary = 0.0
        for (i, value) in sound.enumerated() {
            let angle = 2 * .pi * frequency * Double(i) / rate
            real += Double(value) * cos(angle)
            imaginary += Double(value) * sin(angle)
        }
        return 2 * (real * real + imaginary * imaginary).squareRoot() / Double(sound.count)
    }

    func testSilenceStaysSilentAndNothingGivesNothing() {
        XCTAssertEqual(VoiceEffect.reaper([], sampleRate: rate), [])
        XCTAssertTrue(VoiceEffect.reaper([Float](repeating: 0, count: 2000), sampleRate: rate).allSatisfy { $0 == 0 })
    }

    func testAddsADeepSecondVoiceBelowTheFirst() {
        let made = VoiceEffect.reaper(tone(500, seconds: 1), sampleRate: rate)
        XCTAssertGreaterThan(strength(360, in: made[4000..<18_000]), 0.002) // twice 180: only there with the deep voice
    }

    func testKeepsTheConsonantsClean() {
        let high = VoiceEffect.reaper(tone(7000, seconds: 1), sampleRate: rate)[4000..<18_000]
        XCTAssertGreaterThan(strength(7000, in: high), 0.2) // not lowered: consonants carry the words
        XCTAssertGreaterThan(strength(7000, in: high), 4 * strength(7000 + 48, in: high))
    }

    func testIsNeverRough() {
        let voice = zip(zip(tone(130, seconds: 1), tone(520, seconds: 1)), tone(1500, seconds: 1)).map { $0.0 + $0.1 * 0.5 + $1 * 0.3 }
        let made = VoiceEffect.reaper(voice, sampleRate: rate)[4000..<18_000]
        for flutter in [30.0, 48, 70] { XCTAssertLessThan(strength(flutter, in: ArraySlice(made.map(abs))), 0.02) } // that is what gets on your nerves
        let force = (made.map { Double($0 * $0) }.reduce(0, +) / Double(made.count)).squareRoot()
        XCTAssertGreaterThan(force, 0.3) // and still loud enough for a phone
    }

    func testIsLoudButNeverClips() {
        for loudness in [Float(0.05), 1, 4] {
            let made = VoiceEffect.reaper(tone(180, seconds: 0.5).map { $0 * loudness }, sampleRate: rate)
            let peak = made.map(abs).max() ?? 0
            XCTAssertEqual(peak, VoiceEffect.peak, accuracy: 0.01)
        }
    }

    func testRoomRingsOutAndEndsQuietly() {
        let made = VoiceEffect.reaper(tone(200, seconds: 0.5), sampleRate: rate)
        XCTAssertEqual(made.count, Int(rate * 0.5) + Int(rate * VoiceEffect.tail))
        XCTAssertLessThan(abs(made.last ?? 1), 0.001)
    }

    func testBrokenSamplesDoNotSpread() {
        let made = VoiceEffect.reaper([0.1, .nan, .infinity, 0.2] + tone(200, seconds: 0.1), sampleRate: rate)
        XCTAssertTrue(made.allSatisfy { $0.isFinite })
    }

    func testSpeaksOneSentenceAfterTheOther() {
        XCTAssertEqual(VoiceScript.sentences("Marktanalyse gestartet. Ich prüfe die Nachfrage! Geschäftsmodell gefunden: Neonschilder."),
                       ["Marktanalyse gestartet.", "Ich prüfe die Nachfrage!", "Geschäftsmodell gefunden:", "Neonschilder."])
        XCTAssertEqual(VoiceScript.sentences("Um 14:30 Uhr, z. B. morgen."), ["Um 14 Uhr 30, zum Beispiel morgen."])
        XCTAssertEqual(VoiceScript.sentences("Ja. Klar. Mach ich gleich."), ["Ja. Klar. Mach ich gleich."])
        XCTAssertEqual(VoiceScript.sentences(" 🔥 "), [])
    }

    func testLeavesOutWhatNobodySays() {
        XCTAssertEqual(VoiceScript.german("**Gut** gemacht 🔥 #1"), "Gut gemacht 1")
        XCTAssertEqual(VoiceScript.german("🔥"), "")
        XCTAssertEqual(VoiceScript.german("5 € & 20 %"), "5 Euro und 20 Prozent")
    }

    func testChoosesReaperOnlyForGermanMaleSpeech() {
        XCTAssertTrue(VoiceScript.speaks(language: "de-DE", male: true))
        XCTAssertTrue(VoiceScript.speaks(language: "de", male: true))
        XCTAssertFalse(VoiceScript.speaks(language: "de-DE", male: false))
        XCTAssertFalse(VoiceScript.speaks(language: "en-US", male: true))
    }
}
