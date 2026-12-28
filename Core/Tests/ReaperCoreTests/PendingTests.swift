import XCTest
@testable import ReaperCore

final class PendingTests: XCTestCase {
    private var calendar: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = TimeZone(identifier: "UTC")!; return c }
    private let now = Date(timeIntervalSince1970: 1_798_329_600) // midnight, UTC
    private func one(_ id: String, _ kind: Pending.Kind, hours: Double, _ text: String = "", days: [Int] = []) -> Pending {
        Pending(id: id, kind: kind, at: now.addingTimeInterval(hours * 3600), text: text, days: days)
    }
    private func choose(_ all: [Pending], _ kind: Pending.Kind, everything: Bool = false, hour: Int? = nil, text: String = "") -> PendingRules.Choice {
        PendingRules.choose(all, kind, everything: everything, hour: hour, minute: 0, text: text, now: now, calendar: calendar)
    }

    func testDeletesOnlyWhatIsClear() {
        let (six, seven, timer) = (one("a", .alarm, hours: 6), one("b", .alarm, hours: 7), one("c", .timer, hours: 1))
        XCTAssertEqual(choose([six, seven, timer], .timer), .these([timer]))
        XCTAssertEqual(choose([seven, six], .alarm), .which([six, seven]))
        XCTAssertEqual(choose([six, seven], .alarm, hour: 7), .these([seven]))
        XCTAssertEqual(PendingRules.choose([six, seven, timer], .alarm, everything: false, except: true, hour: 7, minute: 0, text: "", now: now, calendar: calendar), .these([six]))
        XCTAssertEqual(choose([six, seven], .alarm, everything: true), .these([six, seven]))
        XCTAssertEqual(choose([six], .alarm, hour: 9), .nothing)
        XCTAssertEqual(choose([], .reminder), .nothing)
    }

    func testRemindersByTheirWords() {
        let (pills, milk) = (one("a", .reminder, hours: -5, "die Tabletten", days: [1]), one("b", .reminder, hours: 2, "Milch"))
        XCTAssertEqual(choose([pills, milk], .reminder, text: "tabletten"), .these([pills]))
        XCTAssertEqual(PendingRules.due([one("x", .timer, hours: -1), milk], .timer, now: now), [])
    }

    func testSaysThem() {
        let p = Phrases(code: "de")
        XCTAssertEqual(p.pending(one("a", .timer, hours: 0.5), now: now, calendar: calendar), "noch 30 Minuten")
        XCTAssertEqual(p.pending(one("a", .alarm, hours: 7, days: [1, 2, 3, 4, 5, 6, 7]), now: now, calendar: calendar), "7:00 Uhr, jeden Tag")
        XCTAssertEqual(p.pending(one("a", .reminder, hours: 7, "Milch"), now: now, calendar: calendar), "7:00 Uhr: Milch")
        XCTAssertEqual(p.repeating([2, 3, 4, 5, 6]), "werktags")
        XCTAssertEqual(p.repeating([6, 2]), "montags und freitags")
    }
}
