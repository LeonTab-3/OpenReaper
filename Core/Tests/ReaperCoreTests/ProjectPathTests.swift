import XCTest
@testable import ReaperCore

final class ProjectPathTests: XCTestCase {
    func testProjectNames() {
        XCTAssertEqual(ProjectPath.project(" Hunde / Seite! "), "Hunde Seite")
        XCTAssertEqual(ProjectPath.project("../../Müll"), "Müll")
        XCTAssertEqual(ProjectPath.project(String(repeating: "a", count: 90))?.count, 40)
        for bad in ["", "..", "///", " "] { XCTAssertNil(ProjectPath.project(bad), bad) }
    }

    func testFilesStayInside() {
        for good in ["index.html", "css/style.css", "bilder/Hund 1.JPG", "js/app.min.js", "main.py"] { XCTAssertEqual(ProjectPath.file(good), good) }
        for bad in ["", "../index.html", "/etc/a.txt", "a/../b.js", "a//b.js", ".hidden.js", "a/.b.js", "a/b/c/d/e.js", "virus.exe", "index", "a.", "a\\b.js", "a\u{0}.js", " a.js"] { XCTAssertNil(ProjectPath.file(bad), bad) }
    }

    func testPictures() {
        XCTAssertTrue(ProjectPath.isPicture("bilder/a.PNG"))
        XCTAssertFalse(ProjectPath.isPicture("bilder/a.svg"))
    }

    func testSeveralPeople() {
        XCTAssertEqual(People.names(in: "Max, Lisa und Papa"), ["Max", "Lisa", "Papa"])
        XCTAssertEqual(People.names(in: "Max Müller und Lisa and Tom"), ["Max Müller", "Lisa", "Tom"])
        XCTAssertEqual(People.names(in: "Gundula"), ["Gundula"])
    }

    func testOtherMessengers() {
        XCTAssertEqual(OutLinks.telegram("Bin da", to: "0170 1", region: "DE")?.absoluteString, "tg://resolve?phone=491701&text=Bin%20da")
        XCTAssertEqual(OutLinks.signal(to: "0170 1", region: "DE")?.absoluteString, "sgnl://signal.me/#p/+491701")
        XCTAssertEqual(OutLinks.store("Tik Tok")?.query, "media=software&term=Tik%20Tok")
        XCTAssertNotNil(AppLinks.find("Kamera"))
        XCTAssertNil(OutLinks.telegram("a", to: "0170 1", region: "XX"))
        XCTAssertEqual(OutLinks.place(52.5, 13.25), "https://maps.google.com/?q=52.50000,13.25000")
        XCTAssertEqual(OutLinks.walk(to: 52.5, 13.25)?.absoluteString, "https://maps.apple.com/?daddr=52.50000,13.25000&dirflg=w")
    }
}

final class DirectNameTests: XCTestCase {
    func testNames() {
        XCTAssertEqual(DirectName.clean("  Max  Müller "), "Max Müller")
        for bad in ["", "   ", "Max&x=1", "a/b", String(repeating: "a", count: 41)] { XCTAssertNil(DirectName.clean(bad), bad) }
        XCTAssertEqual(DirectName.shortcut(for: "Max", isCall: true), "WhatsApp Anruf Max")
        XCTAssertEqual(DirectName.shortcut(for: "Max", isCall: false), "WhatsApp Max")
    }
}

final class ListWordsTests: XCTestCase {
    func testTicksOffWholeWords() {
        XCTAssertTrue(ListWords.fits("2 Liter Milch", "milch"))
        XCTAssertFalse(ListWords.fits("Milchreis", "Milch"))
        XCTAssertFalse(ListWords.fits("Milch", " "))
    }
}
