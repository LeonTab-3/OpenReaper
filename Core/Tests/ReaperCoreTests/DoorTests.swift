import XCTest
@testable import ReaperCore

final class DoorTests: XCTestCase {
    private func door(_ text: String) -> Door? { URL(string: text).flatMap(Door.init) }

    func testOnlyKnownDoorsOpen() {
        XCTAssertEqual(door("reaper://listen"), .listen)
        XCTAssertEqual(door("ultron://listen"), .listen)
        XCTAssertEqual(door("REAPER://listen/"), .listen)
        XCTAssertEqual(door("reaper://shortcut/done/abc"), .shortcut(.done, "abc"))
        XCTAssertEqual(door("reaper://shortcut/error/abc?errorMessage=weg"), .shortcut(.error, "abc"))
        for bad in ["reaper://ask?text=hi", "reaper://shortcut/done", "reaper://shortcut/what/abc", "https://listen", "ultron://"] { XCTAssertNil(door(bad), bad) }
    }

    func testOrdersForReapersOwnShortcut() throws {
        XCTAssertEqual(HandOrder.switches(["WLAN aus", "Nicht stören an"], code: "U-1")?.json, #"{"code":"U-1","steps":[{"do":"wifi-off"},{"do":"quiet-on"}]}"#)
        XCTAssertNil(HandOrder.switches(["WLAN aus", "Filmabend"], code: "U-1"))
        XCTAssertNil(HandOrder.switches([], code: "U-1"))
        XCTAssertEqual(HandOrder.test(code: "U-1").json, #"{"code":"U-1","steps":[]}"#)
        let words = "Bin \"gleich\" da & bringe 5% mit"
        let json = try XCTUnwrap(HandOrder.message(words, to: "+49170", code: "U-1").json)
        XCTAssertEqual(try JSONDecoder().decode(HandOrder.self, from: Data(json.utf8)).steps, [.init(do: "message", to: "+49170", text: words)])
        let url = try XCTUnwrap(ShortcutLink.run("Reaper", input: json, ticket: "abc"))
        let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems
        XCTAssertEqual(items?.first { $0.name == "text" }?.value, json)
        XCTAssertEqual(items?.filter { $0.name.hasPrefix("x-") }.count, 3)
        XCTAssertEqual(HandOrder.message("Hi", to: "+49170", whatsapp: true, code: "U-1").steps.first?.do, "whatsapp")
        XCTAssertEqual(HandOrder.call("+49170", code: "U-1").json, #"{"code":"U-1","steps":[{"do":"call","to":"+49170"}]}"#)
        XCTAssertTrue(HandOrder.newCode().hasPrefix("U-"))
        XCTAssertNotEqual(HandOrder.newCode(), HandOrder.newCode())
    }

    func testStartsAShortcutByItsName() {
        let url = ShortcutLink.run("WLAN aus & mehr", ticket: "abc")?.absoluteString ?? ""
        XCTAssertTrue(url.hasPrefix("shortcuts://x-callback-url/run-shortcut?name=WLAN%20aus%20%26%20mehr&"), url)
        XCTAssertTrue(url.contains("x-success=reaper%3A%2F%2Fshortcut%2Fdone%2Fabc"), url)
        XCTAssertTrue(url.contains("x-error=reaper%3A%2F%2Fshortcut%2Ferror%2Fabc"), url)
        XCTAssertNil(ShortcutLink.run("  ", ticket: "abc"))
    }
}
