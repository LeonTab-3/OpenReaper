import XCTest

/// Uses the real app like you do: sets it up, talks to it, runs a whole mission, in both directions of the screen.
/// scripts/run-simulator.sh runs it on an iPhone and an iPad and keeps the pictures.
@MainActor
final class ReaperUITests: XCTestCase {
    private let app = XCUIApplication()
    private let springboard = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    private var page: XCUIElement { app.webViews.firstMatch }

    override func setUp() async throws {
        continueAfterFailure = false
        app.launchArguments = ["-AppleLanguages", "(de)", "-AppleLocale", "de_DE"]
    }

    override func tearDown() async throws {
        picture("end")
        XCUIDevice.shared.orientation = .portrait
    }

    func testFirstMinutes() throws {
        openReaper()
        picture("home")

        XCUIDevice.shared.orientation = .landscapeLeft
        XCTAssert(messageBox.waitForExistence(timeout: 10))
        sleep(2)
        XCTAssertGreaterThan(page.frame.width, page.frame.height, "The page didn't turn with the phone")
        picture("home-landscape")

        ask("Hey Jarvis?")
        expect("Ja, Boss?", within: 20)
        picture("jarvis-landscape")

        XCUIDevice.shared.orientation = .portrait
        ask("Guten Morgen, mein Briefing")
        allowEverything(for: 25) // calendar and reminders
        picture("briefing")
        // Without an AI key Reaper must tell what it found itself.
        let told = page.staticTexts.containing(NSPredicate(format: "label CONTAINS[c] 'heute' OR label CONTAINS 'Schlagzeilen'")).firstMatch
        if !told.exists { allowEverything(for: 20) } // a slow simulator asks for the reminders late
        XCTAssert(told.waitForExistence(timeout: 15), "No briefing")

        ask("Wie wird das Wetter in Berlin?")
        expect("Luftfeuchte", within: 25) // a window of its own, beside the spoken answer
        sleep(2)
        picture("windows")
        page.buttons["Fenster schließen"].tap()
        XCTAssert(page.buttons["Fenster schließen"].waitForNonExistence(timeout: 5), "The windows stayed open")
        stillRunning()
    }

    func testMicrophone() throws {
        openReaper()
        page.buttons["Sprechen"].tap()
        allowEverything(for: 12) // speech recognition and microphone
        picture("listening")
        stillRunning()
        XCTAssert(messageBox.exists)
    }

    func testMission() throws {
        openReaper()
        XCUIDevice.shared.orientation = .landscapeLeft
        ask("Bau mir ein Business mit 500 Euro")
        XCTAssert(page.buttons["Mission schließen"].waitForExistence(timeout: 15), "The mission didn't start")
        sleep(2)
        picture("mission-start")
        XCTAssert(page.buttons["Überspringen"].waitForExistence(timeout: 40), "The countdown got stuck")
        for second in stride(from: 5, through: 55, by: 10) {
            sleep(second == 5 ? 5 : 10)
            picture("mission-\(second)s")
            stillRunning()
        }
        let shop = page.buttons["Shop-Entwurf groß ansehen"]
        XCTAssert(shop.waitForExistence(timeout: 30), "The mission didn't finish")
        sleep(2)
        picture("mission-done")

        shop.tap()
        let closeShop = page.buttons["Shop schließen"]
        XCTAssert(closeShop.waitForExistence(timeout: 10))
        picture("mission-shop")
        closeShop.tap()

        page.buttons["Plan"].tap()
        let sheet = app.otherElements["ActivityListView"]
        XCTAssert(sheet.waitForExistence(timeout: 20), "The share sheet didn't open")
        picture("mission-share")
        closeShareSheet()

        page.buttons["Mission schließen"].tap()
        XCTAssert(messageBox.waitForExistence(timeout: 10), "The mission didn't close")
        stillRunning()
    }

    func testScreens() throws {
        openReaper()
        page.buttons["Einstellungen"].tap()
        sleep(2)
        picture("settings")
        app.terminate()

        app.launch() // the setup is done once and for all
        XCTAssert(page.buttons["Sprechen"].waitForExistence(timeout: 30), "The setup came back")
        page.buttons["Chat und Aktivität"].tap()
        XCTAssert(page.buttons["Schließen"].waitForExistence(timeout: 5))
        picture("chat")
        page.buttons["Schließen"].tap()

        page.buttons["Humanoid zeigen"].tap()
        sleep(12) // comes from the internet
        picture("humanoid")
        page.buttons["Zurück wechseln"].tap()
        page.descendants(matching: .any)["Kamera öffnen"].firstMatch.tap() // a switch to iOS, not a button
        // The simulator has none: Reaper must say so and carry on
        allowEverything(for: 8)
        picture("camera")
        stillRunning()
    }

    // MARK: Steps

    private var messageBox: XCUIElement { page.textFields.firstMatch }

    private func openReaper() {
        app.launch()
        XCTAssert(page.waitForExistence(timeout: 30))
        let ready = NSPredicate(format: "label IN {'Fertig', 'Später'}")
        let leave = page.buttons.matching(ready).firstMatch
        if leave.waitForExistence(timeout: 20) { leave.tap() }
        XCTAssert(page.buttons["Sprechen"].waitForExistence(timeout: 20), "Reaper's screen didn't appear")
        sleep(2)
    }

    private func ask(_ text: String) {
        XCTAssert(messageBox.waitForExistence(timeout: 10))
        messageBox.tap()
        messageBox.typeText(text)
        picture("typing")
        let keyboard = app.keyboards.firstMatch
        if keyboard.exists { XCTAssertLessThanOrEqual(messageBox.frame.maxY, keyboard.frame.minY, "The keyboard covers the text box") }
        page.buttons["Senden"].tap()
    }

    private func expect(_ text: String, within seconds: TimeInterval) {
        let found = page.staticTexts.containing(NSPredicate(format: "label CONTAINS %@", text)).firstMatch
        XCTAssert(found.waitForExistence(timeout: seconds), "Reaper didn't say “\(text)”")
    }

    /// Answers iOS's questions with yes, as they come.
    private func allowEverything(for seconds: TimeInterval) {
        let yes = springboard.buttons.matching(NSPredicate(format: "label IN {'Allow', 'OK', 'Allow Full Access', 'Allow While Using App', 'Erlauben', 'Vollen Zugriff erlauben'}")).firstMatch
        let end = Date().addingTimeInterval(seconds)
        while Date() < end {
            if yes.waitForExistence(timeout: 2) { yes.tap() }
        }
    }

    private func closeShareSheet() {
        let close = app.buttons.matching(NSPredicate(format: "label IN {'Close', 'Schließen'} OR identifier == 'header.closeButton'")).firstMatch
        let sheet = app.otherElements["ActivityListView"]
        // On its side an iPhone shows it without a cross: a tap beside it closes it. Upright the cross is there.
        // Never a swipe on the side: that pulls down the Notification Centre.
        let beside = app.otherElements["PopoverDismissRegion"]
        let tap = { (element: XCUIElement, x: Double, y: Double) in
            if element.exists { element.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)).tap() }
        }
        for direction in [XCUIDevice.shared.orientation, .portrait] {
            XCUIDevice.shared.orientation = direction
            sleep(1)
            for way in [{ tap(close, 0.5, 0.5) }, { tap(beside, 0.97, 0.5) }, { tap(beside, 0.03, 0.5) }, { tap(self.app, 0.5, 0.04) }] where sheet.exists {
                way()
                if sheet.waitForNonExistence(timeout: 3) { return }
            }
        }
        XCTAssertFalse(sheet.exists, "The share sheet didn't close")
    }

    private func stillRunning() { XCTAssertEqual(app.state, .runningForeground, "Reaper closed itself") }

    private func picture(_ name: String) {
        let shot = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        shot.name = "\(UIDevice.current.userInterfaceIdiom == .pad ? "ipad" : "iphone")-\(name)"
        shot.lifetime = .keepAlways
        add(shot)
    }
}
