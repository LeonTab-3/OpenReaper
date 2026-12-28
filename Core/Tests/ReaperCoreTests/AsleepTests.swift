import XCTest
@testable import ReaperCore

final class AsleepTests: XCTestCase {
    private func check(_ said: String, _ want: Asleep.Meaning?, line: UInt = #line) { XCTAssertEqual(Asleep.meaning(of: said), want, said, line: line) }

    func testTimeDateAndHello() {
        for said in ["Reaper, wie spät ist es?", "Hey Reaper wie viel Uhr haben wir", "Wie spät ist es, Reaper?", "Jarvis sag mir die Uhrzeit"] { check(said, .time) }
        for said in ["Reaper welcher Tag ist heute", "Reaper, welches Datum haben wir?", "Reaper, der wievielte ist"] { check(said, .date) }
        for said in ["Reaper", "Reaper, bist du da?", "Hey Reaper hörst du mich"] { check(said, .hello) }
    }

    func testOrdersThatNeedNoScreen() {
        check("Reaper mach bitte die Taschenlampe an", .order(.init("torch", number: 1)))
        check("Reaper Licht aus", .order(.init("torch", number: 0)))
        check("Reaper, wie viel Akku habe ich noch?", .order(.init("battery")))
        check("Reaper mach die Musik leiser", .order(.init("quieter")))
        check("Reaper Musik aus", .order(.init("pause")))
        check("Reaper nächstes Lied", .order(.init("next")))
        check("Reaper mach das Radio aus", .order(.init("radiooff")))
        check("Reaper was läuft gerade", .order(.init("playing")))
        check("Reaper Lautstärke auf 40 Prozent", .order(.init("volume", number: 40)))
    }

    func testTimersAlarmsAndLists() {
        check("Reaper stell einen Timer auf 10 Minuten", .order(.init("timer", number: 600)))
        check("Reaper Timer fünf Minuten für Nudeln", .order(.init("timer", text: "Nudeln", number: 300)))
        check("Reaper, erinnere mich in einer Stunde an die Wäsche", .order(.init("remindin", text: "Wäsche", number: 3600)))
        check("Reaper weck mich um 6 Uhr 30", .order(.init("alarm", hour: 6, minute: 30)))
        check("Reaper stell den Wecker auf 7:15", .order(.init("alarm", hour: 7, minute: 15)))
        check("Reaper setz Milch auf die Einkaufsliste", .order(.init("todo", text: "Milch", kind: "shopping")))
    }

    func testLeavesTheRestAlone() {
        for said in ["Reaper warum ist der Himmel blau", "Reaper wie spät ist es in New York", "Reaper ruf Max an", "Reaper weck mich um 25 Uhr", "Reaper stell einen Timer auf blau Minuten",
                     "Reaper mach die Musik aus und stell einen Timer auf 5 Minuten", "Reaper Lautstärke 400"] { check(said, nil) }
    }

    func testReadsWhatTheAIOrdered() {
        XCTAssertEqual(Asleep.order(in: "[do: taschenlampe an]"), "taschenlampe an")
        XCTAssertEqual(Asleep.order(in: "Okay. [do: timer 6 minuten"), "timer 6 minuten")
        XCTAssertNil(Asleep.order(in: "Der Himmel ist blau."))
        XCTAssertEqual(Asleep.meaning(of: "taschenlampe an"), .order(.init("torch", number: 1)))
    }

    func testSpeaksSentenceBySentence() {
        var feed = SentenceFeed()
        XCTAssertEqual(feed.add("Das Licht wird gestreut. Blau"), ["Das Licht wird gestreut."])
        XCTAssertEqual(feed.add(" am meisten"), [])
        XCTAssertEqual(feed.end(), "Blau am meisten")
        XCTAssertNil(feed.end())
    }

    func testNeverReadsAnOrderOut() {
        var feed = SentenceFeed()
        XCTAssertEqual(feed.add("[do: timer 6 minuten] Okay. Gut"), [])
        XCTAssertNil(feed.end())
        XCTAssertEqual(feed.whole, "[do: timer 6 minuten] Okay. Gut")
    }
}
