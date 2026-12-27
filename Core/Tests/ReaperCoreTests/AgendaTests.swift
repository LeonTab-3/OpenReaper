import XCTest
@testable import ReaperCore

final class AgendaTests: XCTestCase {
    private var berlin: Calendar = {
        var c = Calendar(identifier: .gregorian)
        c.timeZone = TimeZone(identifier: "Europe/Berlin")!
        return c
    }()

    private func at(_ day: Int, _ hour: Int, _ minute: Int = 0) -> Date {
        berlin.date(from: DateComponents(year: 2026, month: 10, day: day, hour: hour, minute: minute))!
    }

    func testTodayRunsFromNowToMidnight() {
        let range = AgendaDay.today.range(from: at(5, 14), calendar: berlin)
        XCTAssertEqual(range, DateInterval(start: at(5, 14), end: at(6, 0)))
    }

    func testTomorrowIsAWholeDayEvenWhenTheClocksChange() {
        // On 25 October 2026 the clocks go back: the day has 25 hours.
        let range = AgendaDay.tomorrow.range(from: at(24, 9), calendar: berlin)
        XCTAssertEqual(range, DateInterval(start: at(25, 0), end: at(26, 0)))
        XCTAssertEqual(range.duration, 25 * 3600)
    }

    func testWeekIsTheNextSevenDays() {
        XCTAssertEqual(AgendaDay.week.range(from: at(5, 14), calendar: berlin), DateInterval(start: at(5, 14), end: at(12, 0)))
    }

    func testOneDate() {
        XCTAssertEqual(AgendaDate.range("2026-10-07", calendar: berlin), DateInterval(start: at(7, 0), end: at(8, 0)))
        for bad in ["2026-02-31", "x", ""] { XCTAssertNil(AgendaDate.range(bad, calendar: berlin), bad) }
    }

    func testBirthdaysThatComeNext() {
        let all = [(name: "Max", day: DateComponents(month: 10, day: 7)), (name: "Lisa", day: DateComponents(year: 1990, month: 10, day: 5)), (name: "Oma", day: DateComponents(month: 10, day: 4))]
        let next = Birthdays.next(all, from: at(5, 14), within: 30, calendar: berlin)
        XCTAssertEqual(next.map(\.name), ["Lisa", "Max"])
        XCTAssertEqual(next.map(\.days), [0, 2])
    }

    func testOnlyKnownDays() {
        XCTAssertNil(AgendaDay(rawValue: "year"))
    }

    func testLinesAreSortedAndShort() {
        let entries = [
            AgendaEntry(title: "Zahnarzt\nPraxis", start: at(5, 9, 5), allDay: false),
            AgendaEntry(title: String(repeating: "x", count: 500), start: at(5, 8), allDay: false),
            AgendaEntry(title: "Geburtstag", start: at(5, 0), allDay: true),
            AgendaEntry(title: "  ", start: at(5, 7), allDay: false),
        ]
        let lines = AgendaEntry.lines(entries, day: .today, calendar: berlin)
        XCTAssertEqual(lines.count, 3)
        XCTAssertEqual(lines[0], "all day: Geburtstag")
        XCTAssertLessThan(lines[1].count, 110)
        XCTAssertEqual(lines[2], "09:05: Zahnarzt Praxis")
    }

    func testAWeekNamesTheDate() {
        XCTAssertEqual(AgendaEntry.lines([AgendaEntry(title: "Sport", start: at(7, 18), allDay: false)], day: .week, calendar: berlin), ["2026-10-07 18:00: Sport"])
    }

    func testAtMostTwentyLines() {
        let many = (0..<50).map { AgendaEntry(title: "T\($0)", start: at(5, 8, $0), allDay: false) }
        XCTAssertEqual(AgendaEntry.lines(many, day: .today, calendar: berlin).count, 20)
    }

    func testSharedFilesHavePlainNames() {
        XCTAssertEqual(SharedFile.name("Business-Plan.txt"), "Business-Plan.txt")
        XCTAssertEqual(SharedFile.name("Shop.html"), "Shop.html")
        for bad in ["../x.txt", "a/b.html", "x.exe", ".txt", "", "a b.txt", "x.txt\n", String(repeating: "a", count: 90) + ".txt"] {
            XCTAssertNil(SharedFile.name(bad), bad)
        }
    }
}
