import XCTest
@testable import ReaperCore

final class SleepRulesTests: XCTestCase {
    func testLoadsOnlyWeatherAndWikipedia() {
        XCTAssertNotNil(SleepRules.address("https://api.open-meteo.com/v1/forecast?latitude=52.5&longitude=13.4&timezone=auto"))
        XCTAssertNotNil(SleepRules.address("https://de.wikipedia.org/w/api.php?titles=K%C3%B6ln&origin=*"))
        for bad in ["http://api.open-meteo.com/", "https://example.com/", "https://api.open-meteo.com.evil.example/", "https://me:x@de.wikipedia.org/", "https://de.wikipedia.org:8080/", "file:///etc/hosts", ""] {
            XCTAssertNil(SleepRules.address(bad), bad)
        }
    }

    func testKnowsAQuestion() {
        XCTAssertTrue(SleepRules.asks("An Mama: Ich komme später. Abschicken?"))
        XCTAssertFalse(SleepRules.asks("Abschicken? Schon passiert."))
        XCTAssertFalse(SleepRules.asks(""))
    }

    func testReadsTheReply() {
        XCTAssertEqual(SleepRules.reply(#"{"said":"Es ist 9:30 Uhr.","items":{"reaper.quiz":null},"patch":{}}"#)?.said, "Es ist 9:30 Uhr.")
        XCTAssertEqual(SleepRules.reply(#"{"said":"","front":true,"items":{},"patch":{}}"#)?.front, true)
        XCTAssertEqual(SleepRules.reply(#"{"said":"Okay.","patch":{"autoListen":false,"rate":1.15}}"#)?.wantsRest, true)
        XCTAssertEqual(SleepRules.reply(#"{"said":"Okay.","patch":{"rate":1.15}}"#)?.wantsRest, false)
        XCTAssertNil(SleepRules.reply("{}"))
        XCTAssertNil(SleepRules.reply("nonsense"))
    }
}
