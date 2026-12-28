import XCTest
@testable import ReaperCore

final class PeopleTests: XCTestCase {
    private let mum = Person(name: "Mama", others: [], numbers: [.init("030 123", isMobile: false), .init("0170 / 555-12", isMobile: true)])
    private let max = Person(name: "Max Müller", others: ["Max", "Müller", "Maxi"], numbers: [.init("+49 171 1", isMobile: true)])
    private let other = Person(name: "Max Schmidt", others: ["Max", "Schmidt"], numbers: [.init("0172 2", isMobile: true)])
    private let mute = Person(name: "Max", others: ["Max"], numbers: [])

    func testFindsWhoYouMean() {
        XCTAssertEqual(People.find("mama", among: [mum, max]), .one(name: "Mama", number: "017055512"))
        XCTAssertEqual(People.find("Maxi", among: [max, other]), .one(name: "Max Müller", number: "+491711"))
        XCTAssertEqual(People.find("max schmidt", among: [max, other]), .one(name: "Max Schmidt", number: "01722"))
        XCTAssertEqual(People.find("Müller", among: [max]), .one(name: "Max Müller", number: "+491711"))
    }

    func testAsksInsteadOfGuessing() {
        XCTAssertEqual(People.find("Max", among: [max, other, mute]), .several(["Max Müller", "Max Schmidt"]))
        XCTAssertEqual(People.find("Max", among: [mute]), .nobody)
        XCTAssertEqual(People.find("Ma", among: [mum, max]), .nobody)
        XCTAssertEqual(People.find("", among: [mum]), .nobody)
    }

    func testFindsPartsAndWhatSoundsAlike() {
        let work = Person(name: "Max Müller Arbeit", others: ["Max", "Müller Arbeit"], numbers: [.init("1111", isMobile: false)])
        let sophie = Person(name: "Sophie Maier", others: ["Sophie", "Maier"], numbers: [.init("030 9", isMobile: false), .init("0171 9", isMobile: true)])
        XCTAssertEqual(People.find("Max Müller", among: [work]), .one(name: "Max Müller Arbeit", number: "1111"))
        XCTAssertEqual(People.find("Sofie", among: [sophie, max]), .one(name: "Sophie Maier", number: "01719", isSure: false))
        XCTAssertEqual(People.find("Sofie Meyer", among: [sophie, max]), .one(name: "Sophie Maier", number: "01719", isSure: false))
        XCTAssertEqual(People.find("Sophie", among: [sophie], landline: true), .one(name: "Sophie Maier", number: "0309"))
        XCTAssertEqual(People.find("Tobias", among: [sophie, max, mum]), .nobody)
        XCTAssertEqual(["Müller", "Mueller", "Miller"].map(Sound.code), ["657", "657", "657"])
        XCTAssertEqual(Sound.code("Wikipedia"), "3412")
    }

    func testTheSameNameWithTwoNumbersIsNotSure() {
        let again = Person(name: "Mama", others: [], numbers: [.init("0171 7", isMobile: true)])
        XCTAssertEqual(People.find("Mama", among: [mum, again]), .one(name: "Mama", number: "017055512", isSure: false))
    }

    func testTheSamePersonTwiceIsOne() {
        XCTAssertEqual(People.find("Mama", among: [mum, mum]), .one(name: "Mama", number: "017055512"))
    }

    func testNumbersForOtherCountries() {
        XCTAssertEqual(PhoneNumber.international("0170 555-12", region: "DE"), "4917055512")
        XCTAssertEqual(PhoneNumber.international("0043 660 1", region: "DE"), "436601")
        XCTAssertEqual(PhoneNumber.international("+41 79 1", region: "DE"), "41791")
        XCTAssertNil(PhoneNumber.international("0170 555", region: "XX"))
        XCTAssertNil(PhoneNumber.international("110", region: "DE"))
    }

    func testMessagesToSomebody() {
        XCTAssertEqual(OutLinks.message(.whatsapp, "Hi", to: "0170 1", region: "DE")?.absoluteString, "https://wa.me/491701?text=Hi")
        XCTAssertEqual(OutLinks.message(.sms, "Hi", to: "0170 1", region: "DE")?.absoluteString, "sms:01701&body=Hi")
        XCTAssertNil(OutLinks.message(.whatsapp, "Hi", to: "0170 1", region: "XX"))
    }

    func testANicknameIsTheSameInEveryCase() {
        for called in ["bester Freund", "besten Freund", "Mein bester Freund", "meinem besten Freund"] { XCTAssertEqual(People.nickname(called), "beste freund", called) }
        XCTAssertEqual(People.nickname("Schwester"), "schwester")
        XCTAssertEqual(People.nickname("Besteck"), "besteck")
    }
}
