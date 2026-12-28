import XCTest
@testable import ReaperCore

final class SpokenGermanTests: XCTestCase {
    private func check(_ pairs: [(String, String)], line: UInt = #line) {
        for (written, said) in pairs { XCTAssertEqual(VoiceScript.german(written), said, line: line) }
    }

    func testClockTimes() {
        check([
            ("Es ist 6:30 Uhr.", "Es ist 6 Uhr 30."), ("Es ist 13:05 Uhr.", "Es ist 13 Uhr 5."), ("Wecker um 7:00 Uhr steht.", "Wecker um 7 Uhr steht."),
            ("Wecker: 6:00, 6:10 und 6:20.", "Wecker: 6 Uhr, 6 Uhr 10 und 6 Uhr 20."), ("Um 14.30 Uhr", "Um 14 Uhr 30"), ("Es ist 1:00 Uhr", "Es ist ein Uhr"), ("Um 21:15 Uhr", "Um 21 Uhr 15"),
        ])
    }

    func testDates() {
        check([
            ("Am 3. März ist es soweit.", "Am dritten März ist es soweit."), ("Heute ist Montag, der 28. Dezember.", "Heute ist Montag, der achtundzwanzigste Dezember."),
            ("Montag, 1. Januar", "Montag, erster Januar"), ("Am 24.12. ist Heiligabend.", "Am vierundzwanzigsten Dezember ist Heiligabend."), ("Bis zum 07.01.2027", "Bis zum siebten Januar 2027"),
            ("Vom 30. April", "Vom dreißigsten April"), ("Die 2. Halbzeit", "Die zweite Halbzeit"), ("In der 2. Halbzeit", "In der zweiten Halbzeit"), ("Du bist 18. Danke.", "Du bist 18. Danke."),
        ])
        XCTAssertEqual(VoiceScript.sentences("Dein Zahnarzttermin ist am 3. März um 9:00 Uhr. Alles klar?"), ["Dein Zahnarzttermin ist am dritten März um 9 Uhr.", "Alles klar?"])
    }

    func testLists() {
        check([("Hier, Boss: 1. Handyreparatur: Displays tauschen. 2. Nachhilfe: Mathe.", "Hier, Boss: Erstens, Handyreparatur: Displays tauschen. Zweitens, Nachhilfe: Mathe.")])
    }

    func testMoneyAndNumbers() {
        check([
            ("Das kostet 12,50 Euro.", "Das kostet 12 Euro 50."), ("Nur 0,99 €", "Nur 99 Cent"), ("Genau 20,00 €", "Genau 20 Euro"), ("Rund 1.733 Euro", "Rund 1.733 Euro"), ("1.299,05 Euro", "1.299 Euro 5"), ("Das ist 1 Euro", "Das ist ein Euro"),
            ("Bayern gewinnt 2:1.", "Bayern gewinnt 2 zu 1."), ("5–7 Minuten", "5 bis 7 Minuten"), ("3 x 4 = 12", "3 mal 4 = 12"), ("Es sind −4 °C.", "Es sind -4 Grad."), ("7,5° heute", "7,5 Grad heute"), ("50 $", "50 Dollar"),
        ])
    }

    func testUnitsAndShortForms() {
        check([
            ("80 km/h", "80 Kilometer pro Stunde"), ("12 km entfernt", "12 Kilometer entfernt"), ("3 kg Mehl", "3 Kilo Mehl"), ("64 GB frei", "64 Gigabyte frei"), ("20 m² groß", "20 Quadratmeter groß"), ("180 cm.", "180 Zentimeter."),
            ("z. B. Brot, ca. 5 Stück", "zum Beispiel Brot, circa 5 Stück"), ("Brot, Käse usw.", "Brot, Käse und so weiter."), ("Mama bzw. Papa", "Mama beziehungsweise Papa"), ("5 Mio. Leute", "5 Millionen Leute"),
        ])
    }

    func testPhoneNumbersDigitByDigit() {
        check([("Sag jetzt: Ruf 112 an.", "Sag jetzt: Ruf 1 1 2 an."), ("Der Sperrnotruf ist 116116, Tag und Nacht.", "Der Sperrnotruf ist 1 1 6 1 1 6, Tag und Nacht."), ("Ruf 116117 an.", "Ruf 1 1 6 1 1 7 an."), ("Ruf 0800 1110111 an.", "Ruf 0 8 0 0 1 1 1 0 1 1 1 an."), ("Das kostet 116116 Euro.", "Das kostet 116116 Euro.")])
        check([("Das ist 5/6.", "Das ist 5 Sechstel."), ("Es ist 1/2.", "Es ist ein halb."), ("Gekürzt: 12/18.", "Gekürzt: 12 durch 18."), ("a² plus b²", "a Quadrat plus b Quadrat"), ("80 m²", "80 Quadratmeter")])
        check([("Ruf die 112 an.", "Ruf die 1 1 2 an."), ("Die Nummer ist 0171 2345678.", "Die Nummer ist 0 1 7 1 2 3 4 5 6 7 8."), ("Im Jahr 2027", "Im Jahr 2027"), ("Das sind 112 Euro", "Das sind 112 Euro")])
    }

    func testForeignNames() {
        check([("Öffne YouTube auf dem iPhone.", "Öffne Jutjub auf dem Eifohn."), ("Ab ins Gym!", "Ab ins Dschimm!"), ("Die USA und die EU", "Die U S A und die E U"), ("Gymnasium", "Gymnasium"), ("Am Eis", "Am Eis"), ("Zwei iPhones, drei Clips", "Zwei Eifohns, drei Klipps"), ("Hey, deine Checkliste", "Hej, deine Tscheckliste"), ("Hits", "Hitts"), ("Hitze", "Hitze"), ("YouTube-Video", "Jutjub-Video")])
    }

    func testIsQuickEnoughToTalk() {
        _ = VoiceScript.german("Los")
        let start = Date()
        for _ in 0..<50 { _ = VoiceScript.german("Am 3. März um 9:00 Uhr kostet das iPhone 12,50 Euro, z. B. bei YouTube.") }
        XCTAssertLessThan(Date().timeIntervalSince(start), 1) // under 20 ms each, on this slow machine
    }
}
