import XCTest
@testable import ReaperCore

final class RadioTests: XCTestCase {
    func testSpokenNamesAreSpelledLikeTheDirectory() {
        XCTAssertEqual(RadioRules.spellings(of: "eins live"), ["1live", "1 live", "eins live"])
        XCTAssertEqual(RadioRules.spellings(of: "SWR 3"), ["swr3", "swr 3"])
        XCTAssertEqual(RadioRules.spellings(of: "Antenne Bayern"), ["antenne bayern"])
        XCTAssertEqual(RadioRules.spellings(of: "  "), [])
    }

    func testTheSearchEscapesTheName() {
        XCTAssertEqual(RadioRules.search("a&b", at: "example.org")?.absoluteString.contains("name=a%26b"), true)
    }

    func testTheVeryNameComesFirstAndUnplayableOnesAreLeftOut() {
        let answer = Data("""
        [{"name":"1LIVE diggi","url_resolved":"https://a.example/1","codec":"MP3","hls":0},
         {"name":"1LIVE","url_resolved":"http://plain.example/2","codec":"MP3","hls":0},
         {"name":"1LIVE","url_resolved":"https://a.example/3","codec":"OGG","hls":0},
         {"name":" 1 Live ","url_resolved":"https://a.example/4","codec":"AAC+","hls":1},
         {"name":null,"url_resolved":"https://a.example/5"}]
        """.utf8)
        XCTAssertEqual(RadioRules.stations(in: answer, called: "1live").map(\.url.path), ["/4", "/1"])
    }

    func testAStrangeAnswerIsNoStation() {
        XCTAssertEqual(RadioRules.stations(in: Data("<html>".utf8), called: "x"), [])
    }
}
