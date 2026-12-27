import XCTest
@testable import ReaperCore

final class AppointmentTests: XCTestCase {
    private var calendar: Calendar { var c = Calendar(identifier: .gregorian); c.timeZone = TimeZone(identifier: "Europe/Berlin")!; return c }
    private func date(_ text: String) -> Date { calendar.date(from: Moment.parts(text)!)! }

    func testFitsByTheWordsOfItsTitle() {
        XCTAssertTrue(AppointmentRules.fits("Zahnarzt Dr. Müller", "zahnarzt"))
        XCTAssertTrue(AppointmentRules.fits("Zahnarzt Dr. Müller", "muller zahnarzt"))
        XCTAssertTrue(AppointmentRules.fits("Friseur", ""))
        XCTAssertFalse(AppointmentRules.fits("Friseur", "Zahnarzt"))
    }

    func testMovesOnlyWhatYouSaid() {
        let (start, to) = (date("2027-01-04T10:30"), Moment.parts("2027-01-08T15:00")!)
        XCTAssertEqual(AppointmentRules.moved(start, to: to, keeping: "time", calendar: calendar), date("2027-01-04T15:00"))
        XCTAssertEqual(AppointmentRules.moved(start, to: to, keeping: "day", calendar: calendar), date("2027-01-08T10:30"))
        XCTAssertEqual(AppointmentRules.moved(start, to: to, keeping: "both", calendar: calendar), date("2027-01-08T15:00"))
    }

    func testSaysTheHeading() {
        XCTAssertEqual(Heading.german(0), "Norden")
        XCTAssertEqual(Heading.german(350), "Norden")
        XCTAssertEqual(Heading.german(92), "Osten")
        XCTAssertEqual(Heading.north(from: 90), "links von dir")
        XCTAssertEqual(Heading.north(from: 270), "rechts von dir")
        XCTAssertEqual(Heading.north(from: 180), "hinter dir")
    }
}
