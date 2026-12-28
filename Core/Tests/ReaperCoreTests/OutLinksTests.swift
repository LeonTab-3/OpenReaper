import XCTest
@testable import ReaperCore

final class OutLinksTests: XCTestCase {
    func testRoutesAndPages() {
        XCTAssertEqual(OutLinks.route(to: "Köln Dom")?.absoluteString, "https://maps.apple.com/?daddr=K%C3%B6ln%20Dom")
        XCTAssertNil(OutLinks.route(to: ""))
        XCTAssertEqual(OutLinks.route(to: "Bonn", by: .bike)?.absoluteString, "https://maps.apple.com/?daddr=Bonn&dirflg=b")
        XCTAssertEqual(OutLinks.web("wikipedia.de")?.absoluteString, "https://wikipedia.de")
        XCTAssertEqual(OutLinks.web("https://github.com/a")?.absoluteString, "https://github.com/a")
        XCTAssertEqual(OutLinks.web("https://www.amazon.de/s?k=Kopfh%C3%B6rer")?.absoluteString, "https://www.amazon.de/s?k=Kopfh%C3%B6rer")
        XCTAssertEqual(OutLinks.web("rote & blaue Schuhe")?.absoluteString, "https://duckduckgo.com/?q=rote%20%26%20blaue%20Schuhe")
        XCTAssertEqual(OutLinks.web("javascript:alert(1)")?.host, "duckduckgo.com")
        XCTAssertNil(OutLinks.web("  "))
        XCTAssertEqual(OutLinks.spotify("Apache 207")?.absoluteString, "spotify:search:Apache%20207")
    }

    func testMessagesCarryTheirWords() {
        XCTAssertEqual(OutLinks.message(.whatsapp, "Bin 10% später & müde")?.absoluteString, "https://wa.me/?text=Bin%2010%25%20sp%C3%A4ter%20%26%20m%C3%BCde")
        XCTAssertEqual(OutLinks.message(.sms, "Hallo Mama")?.absoluteString, "sms:&body=Hallo%20Mama")
        XCTAssertEqual(OutLinks.message(.mail, "a&subject=b")?.absoluteString, "mailto:?body=a%26subject%3Db")
        XCTAssertNil(OutLinks.message(.sms, ""))
    }

    func testMoments() {
        XCTAssertEqual(Moment.parts("2026-12-28T15:05"), DateComponents(year: 2026, month: 12, day: 28, hour: 15, minute: 5))
        for bad in ["", "2026-13-01T10:00", "2026-12-28T25:00", "morgen", "2026-12-28T15:05:00"] { XCTAssertNil(Moment.parts(bad), bad) }
    }
}
