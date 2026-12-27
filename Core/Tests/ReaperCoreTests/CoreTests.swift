import Foundation
import XCTest
@testable import ReaperCore

final class CoreTests: XCTestCase {
    // MARK: What it says
    func testClockInBothLanguages() {
        XCTAssertEqual(Phrases(language: .english).clock(0, 5), "12:05 AM")
        XCTAssertEqual(Phrases(language: .english).clock(19, 30), "7:30 PM")
        XCTAssertEqual(Phrases(language: .german).clock(7, 5), "7:05 Uhr")
    }

    func testSpanInBothLanguages() {
        XCTAssertEqual(Phrases(language: .english).span(3661), "1 hour 1 minute 1 second")
        XCTAssertEqual(Phrases(language: .english).span(600), "10 minutes")
        XCTAssertEqual(Phrases(language: .german).span(5400), "1 Stunde 30 Minuten")
    }

    // MARK: Where the AI key may go
    func testOnlyKnownAIServicesGetTheKey() {
        XCTAssertNotNil(CloudRules.endpoint("https://openrouter.ai/api/v1/chat/completions"))
        XCTAssertNotNil(CloudRules.endpoint("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"))
        for bad in [
            "http://openrouter.ai/api/v1/chat/completions",
            "https://openrouter.ai.evil.com/api/v1/chat/completions",
            "https://openrouter.ai@evil.com/chat/completions",
            "https://user:pw@openrouter.ai/chat/completions",
            "https://openrouter.ai:8443/chat/completions",
            "https://openrouter.ai/api/v1/models",
            "",
        ] { XCTAssertNil(CloudRules.endpoint(bad), bad) }
    }

    // MARK: Lookups
    func testLookupAddressesAreFixed() {
        XCTAssertEqual(LookupRules.url(kind: "web", query: "a&b=c d", region: "DE")?.absoluteString, "https://html.duckduckgo.com/html/?q=a%26b%3Dc%20d")
        XCTAssertEqual(LookupRules.url(kind: "news", query: "", region: "DE")?.absoluteString, "https://news.google.com/rss?hl=de&gl=DE&ceid=DE:de")
        XCTAssertEqual(LookupRules.url(kind: "news", query: "Tesla", region: "US")?.absoluteString, "https://news.google.com/rss/search?q=Tesla&hl=en-US&gl=US&ceid=US:en")
        XCTAssertNil(LookupRules.url(kind: "file", query: "x", region: nil))
        XCTAssertEqual(LookupRules.url(kind: "matches", query: "Köln/..", region: "DE")?.absoluteString, "https://api.openligadb.de/getmatchesbyteam/K%C3%B6ln%2F%2E%2E/3/6")
        XCTAssertEqual(LookupRules.url(kind: "table", query: "bl1/2026", region: "DE")?.absoluteString, "https://api.openligadb.de/getbltable/bl1/2026")
        XCTAssertEqual(LookupRules.url(kind: "rate", query: "USD/EUR", region: "DE")?.absoluteString, "https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR")
        XCTAssertEqual(LookupRules.url(kind: "coin", query: "bitcoin", region: "DE")?.host, "api.coingecko.com")
        for (kind, query) in [("table", "bl1/../x"), ("rate", "USD/EUR&x=1"), ("coin", "bitcoin&a"), ("matches", ""), ("coin", "bitcoin\n")] { XCTAssertNil(LookupRules.url(kind: kind, query: query, region: nil), query) }
    }

    // MARK: Files of the app
    func testFilesStayInsideTheApp() {
        XCTAssertEqual(WebFiles.relativePath("/"), "index.html")
        XCTAssertEqual(WebFiles.relativePath("/sentinel/index.html"), "sentinel/index.html")
        XCTAssertEqual(WebFiles.relativePath("/settings"), "index.html")
        XCTAssertNil(WebFiles.relativePath("/../Info.plist"))
        XCTAssertNil(WebFiles.relativePath("/assets/../../x.js"))
        XCTAssertEqual(WebFiles.mimeType("a.js"), "text/javascript")
        XCTAssertEqual(WebFiles.mimeType("a.woff2"), "font/woff2")
        XCTAssertEqual(WebFiles.mimeType("a.unknown"), "application/octet-stream")
    }

    // MARK: Apps
    func testFindsAppsByTheirSpokenName() {
        XCTAssertEqual(AppLinks.find(" whatsapp ")?.url.absoluteString, "whatsapp://")
        XCTAssertEqual(AppLinks.find("Google Maps")?.name, "Google Maps")
        XCTAssertNil(AppLinks.find("the door"))
        let heard = ["Whats App": "WhatsApp", "Whats": "WhatsApp", "die Whatsapp-App": "WhatsApp", "Tik Tok": "TikTok", "You Tube": "YouTube", "App Instagram": "Instagram",
                     "app store": "App Store", "Disney Plus": "Disney Plus", "Sound Cloud": "SoundCloud", "X": "X", "Wo ist": "Wo ist"]
        for (said, name) in heard { XCTAssertEqual(AppLinks.find(said)?.name, name, said) }
        for nothing in ["", "App", "die App", "-"] { XCTAssertNil(AppLinks.find(nothing), nothing) }
    }

    func testPhoneNumbers() {
        XCTAssertEqual(PhoneNumber.url("+4930123456")?.absoluteString, "tel:+4930123456")
        XCTAssertNil(PhoneNumber.url("*21*123#"))
        XCTAssertNil(PhoneNumber.url("12"))
    }

    // MARK: Voices
    func testPicksTheVoiceYouChose() {
        let voices = [
            VoiceInfo(id: "com.apple.voice.compact.de-DE.Anna", language: "de-DE", gender: .female, quality: 1),
            VoiceInfo(id: "com.apple.voice.enhanced.de-DE.Markus", language: "de-DE", gender: .male, quality: 2),
            VoiceInfo(id: "com.apple.eloquence.de-DE.Grandpa", language: "de-DE", gender: .male, quality: 3),
            VoiceInfo(id: "com.apple.voice.compact.en-GB.Daniel", language: "en-GB", gender: .male, quality: 1),
            VoiceInfo(id: "com.apple.voice.premium.en-US.Evan", language: "en-US", gender: .male, quality: 3),
        ]
        XCTAssertEqual(VoiceRules.pick(voices, language: "de-DE", male: true)?.id, "com.apple.voice.enhanced.de-DE.Markus")
        XCTAssertEqual(VoiceRules.pick(voices, language: "de-DE", male: false)?.id, "com.apple.voice.compact.de-DE.Anna")
        XCTAssertEqual(VoiceRules.pick(voices, language: "en-GB", male: true)?.id, "com.apple.voice.compact.en-GB.Daniel")
        XCTAssertNil(VoiceRules.pick(voices, language: "hi-IN", male: true))
    }

    func testSpeechRateStaysUnderstandable() {
        XCTAssertEqual(VoiceRules.rate(1), 0.5, accuracy: 0.001)
        XCTAssertEqual(VoiceRules.rate(1.5), 0.6, accuracy: 0.001)
        XCTAssertEqual(VoiceRules.rate(0.7), 0.35, accuracy: 0.001)
        XCTAssertEqual(VoiceRules.rate(99), 0.7, accuracy: 0.001)
        XCTAssertEqual(VoiceRules.rate(.nan), 0.5, accuracy: 0.001)
    }

    // MARK: Messages from the page
    func testReadsArgumentsAndChannels() throws {
        struct Args: Decodable { let url: String; let onData: ChannelID }
        let args = try JSONDecoder().decode(Args.self, from: Data(#"{"url":"x","onData":"__CHANNEL__:42"}"#.utf8))
        XCTAssertEqual(args.onData.value, 42)
        XCTAssertThrowsError(try JSONDecoder().decode(Args.self, from: Data(#"{"url":"x","onData":"alert(1)"}"#.utf8)))
    }

    func testAChannelMessageIsPlainData() {
        XCTAssertEqual(ChannelID(42).script(index: 0, message: ["text": "say \"hi\"\n"]), #"window.__TAURI_INTERNALS__.runCallback(42,{"index":0,"message":{"text":"say \"hi\"\n"}})"#)
        XCTAssertEqual(ChannelID(42).closing(index: 3), #"window.__TAURI_INTERNALS__.runCallback(42,{"end":true,"index":3})"#)
    }
}
