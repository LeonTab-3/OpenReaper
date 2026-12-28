import Foundation

/// How German is said when it is written short: "6:30 Uhr", "am 3. März", "12,50 €", "80 km/h", "YouTube".
/// The library behind Reaper's own voice reads those wrong ("sechs Uhr dreißig Uhr", "am drei März").
enum SpokenGerman {
    private static let months = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]
    private static let monthNames = months.joined(separator: "|")
    private static let firstOrdinals = ["", "erst", "zweit", "dritt", "viert", "fünft", "sechst", "siebt", "acht", "neunt", "zehnt", "elft", "zwölft", "dreizehnt", "vierzehnt", "fünfzehnt", "sechzehnt", "siebzehnt", "achtzehnt", "neunzehnt"]
    private static let ones = ["", "einund", "zweiund", "dreiund", "vierund", "fünfund", "sechsund", "siebenund", "achtund", "neunund"]
    private static let tens = [2: "zwanzigst", 3: "dreißigst"]

    /// Written, and as the voice needs it to sound right.
    private static let names: [(String, String)] = [
        ("YouTube", "Jutjub"), ("iPhone", "Eifohn"), ("iPad", "Eipäd"), ("Smartphone", "Smartfohn"), ("Snapchat", "Snäptschätt"), ("Facebook", "Fejsbuk"), ("FaceTime", "Fejstaim"),
        ("WiFi", "Weifei"), ("Gym", "Dschimm"), ("Livestream", "Leifstriem"), ("Fortnite", "Fortneit"), ("Minecraft", "Meinkraft"), ("Apple Music", "Apple Miusik"), ("Champions League", "Tschämpiens Lieg"),
        ("Hoodie", "Huddi"), ("Game", "Gejm"), ("Gaming", "Gejming"), ("nice", "neis"), ("Meeting", "Mieting"), ("Feature", "Fietscher"), ("Deadline", "Dettlein"), ("Influencer", "Influenzer"),
        ("Shake", "Schejk"), ("Steak", "Stejk"), ("Smoothie", "Smufi"), ("PayPal", "Pejpäl"), ("eBay", "Ibej"), ("Startup", "Startapp"), ("chatten", "tschätten"), ("Bitcoin", "Bitkeun"), ("Spotify", "Spottifei"), ("Groq", "Grock"), ("Croissant", "Kroassang"),
        ("USA", "U S A"), ("EU", "E U"), ("USB", "U S B"), ("UFC", "U F C"), ("ADAC", "A D A C"), ("ICE", "I C E"), ("DAX", "Dachs"), ("PIN", "Pinn"),
        ("Feedback", "Fiedbäck"), ("Hit", "Hitt"), ("Rap", "Räpp"), ("HipHop", "Hipp Hopp"), ("Hip-Hop", "Hipp Hopp"), ("Lounge", "Laundsch"), ("Chillout", "Tschillaut"), ("1LIVE", "Eins Laif"),
        ("Energy", "Ennerdschi"), ("BigFM", "Bigg F M"), ("Sunshine", "Sannschein"), ("Backup", "Bäckapp"), ("Cloud", "Klaud"), ("Hotspot", "Hottspott"), ("PlayStation", "Plejstejschen"), ("Steam", "Stiem"),
        ("Snap", "Snäpp"), ("Story", "Storri"), ("Reel", "Riel"), ("Meme", "Miem"), ("Challenge", "Tschällentsch"), ("Bye", "Bai"), ("Hey", "Hej"), ("Check", "Tscheck"),
        ("checken", "tschecken"), ("Checkliste", "Tscheckliste"), ("Reset", "Rissett"), ("Cashflow", "Käschfloh"), ("Reselling", "Riesselling"), ("E-Book", "Iebuck"), ("Clip", "Klipp"), ("Location", "Lohkejschen"),
        ("Catering", "Kejtering"), ("Foodtruck", "Fudtrack"), ("Sneaker", "Snieker"), ("Second-Hand", "Sekkend-Händ"), ("Secondhand", "Sekkendhänd"), ("Trading", "Trejding"), ("Trader", "Trejder"), ("ETF", "E T F"),
        ("Outlook", "Autluck"), ("Gmail", "Dschimejl"), ("CapCut", "Käppkatt"), ("Notion", "Nohschen"), ("Dropshipping", "Droppschipping"),
    ]
    private static let nameSounds = Dictionary(names, uniquingKeysWith: { first, _ in first })
    private static let units: [(String, String)] = [
        ("km/h", "Kilometer pro Stunde"), ("m/s", "Meter pro Sekunde"), ("km", "Kilometer"), ("cm", "Zentimeter"), ("mm", "Millimeter"), ("m²", "Quadratmeter"), ("m", "Meter"), ("kg", "Kilo"), ("g", "Gramm"), ("ml", "Milliliter"), ("l", "Liter"),
        ("kWh", "Kilowattstunden"), ("GB", "Gigabyte"), ("MB", "Megabyte"), ("TB", "Terabyte"), ("Mio\\.", "Millionen"), ("Mrd\\.", "Milliarden"), ("Min\\.", "Minuten"), ("Std\\.", "Stunden"), ("°C", "Grad"), ("°", "Grad"), ("\\$", "Dollar"),
    ]
    private static let shortForms: [(String, String)] = [
        ("z\\. ?B\\.", "zum Beispiel"), ("d\\. ?h\\.", "das heißt"), ("u\\. ?a\\.", "unter anderem"), ("ca\\.", "circa"), ("bzw\\.", "beziehungsweise"), ("usw\\.(?=\\s*$)", "und so weiter."), ("usw\\.", "und so weiter"),
        ("inkl\\.", "inklusive"), ("evtl\\.", "eventuell"), ("ggf\\.", "gegebenenfalls"), ("Nr\\.", "Nummer"), ("Dr\\.", "Doktor"), ("vs\\.", "gegen"), ("Tel\\.", "Telefon"),
    ]

    private struct Rule {
        let shape: NSRegularExpression
        let said: ([String]) -> String?
        init(_ pattern: String, ignoresCase: Bool = false, _ said: @escaping ([String]) -> String?) {
            // The patterns are all in this file, and a test runs every one.
            shape = try! NSRegularExpression(pattern: pattern, options: ignoresCase ? [.caseInsensitive] : [])
            self.said = said
        }
    }

    private static let edge = "(?<![\\p{L}\\p{N}])"
    private static let end = "(?![\\p{L}\\p{N}])"
    /// In this order: a date is no decimal, a time no score.
    private static let rules: [Rule] =
        shortForms.map { form in Rule(edge + form.0) { _ in form.1 } }
        + dates + numbers
        + units.map { unit in Rule("(?<=\\d) ?\(unit.0)\(end)") { _ in " \(unit.1)" } }
        + [Rule("\(edge)(\(names.map(\.0).joined(separator: "|")))(s?)\(end)") { m in nameSounds[m[1]].map { $0 + m[2] } }]

    private static let dates: [Rule] = [
        Rule("\(edge)(\\d{1,2})\\. ?(\\d{1,2})\\.(?: ?(\\d{4})\(end))?") { m in
            guard let day = Int(m[1]), let month = Int(m[2]), (1...31).contains(day), (1...12).contains(month) else { return nil }
            return "\(day). \(months[month - 1])" + (m[3].isEmpty ? "" : " \(m[3])")
        },
        Rule("(\\p{L}+,? |^|[.!?:,] )(\\d{1,2})\\. (?=(?:\(monthNames))\(end))") { m in
            Int(m[2]).flatMap { ordinal($0, m[1].contains(",") || !m[1].contains(where: \.isLetter) ? "er" : m[1].lowercased() == "der " ? "e" : "en") }.map { "\(m[1])\($0) " }
        },
        Rule("\(edge)((?:in|von|zu|mit|nach|seit|aus|bei) der|im|am|zum|beim|dem|den|vom|jeden|jedem) (\\d{1,2})\\. (?=\\p{L})", ignoresCase: true) { m in
            Int(m[2]).flatMap { ordinal($0, "en") }.map { "\(m[1]) \($0) " }
        },
        Rule("\(edge)(der|die|das) (\\d{1,2})\\. (?=\\p{L})", ignoresCase: true) { m in Int(m[2]).flatMap { ordinal($0, "e") }.map { "\(m[1]) \($0) " } },
        Rule("(^|[.!?:] )(\\d{1,2})\\. (?=\\p{Lu})") { m in
            guard let place = Int(m[2]), (1...12).contains(place) else { return nil }
            return "\(m[1])\((firstOrdinals[place] + "ens").capitalized), "
        },
    ]

    private static let numbers: [Rule] = [
        Rule("\(edge)(\\d{1,2})[:.](\\d{2}) Uhr\(end)") { clock($0) },
        Rule("\(edge)(\\d{1,2}):(\\d{2})\(end)(?!:)") { clock($0) },
        Rule("\(edge)1 (?=(?:Uhr|Euro|Dollar|Grad|Prozent|Kilometer|Kilo|Meter|Liter)\(end))") { _ in "ein " },
        Rule("\(edge)(\\d{1,2}):(\\d)\(end)") { "\($0[1]) zu \($0[2])" },
        Rule("\(edge)(\\d[\\d.]*),(\\d{2}) ?(?:€|Euro\(end))") { m in
            guard let cents = Int(m[2]) else { return nil }
            if m[1] == "0" { return "\(cents) Cent" }
            return "\(m[1] == "1" ? "ein" : m[1]) Euro" + (cents == 0 ? "" : " \(cents)")
        },
        Rule("(?<=\\d)–(?=\\d)") { _ in " bis " },
        Rule("(?<=\\d) ?[x×] ?(?=\\d)") { _ in " mal " },
        Rule("−(?=\\d)") { _ in "-" },
        Rule("(?<=\\b[a-ln-z])²") { _ in " Quadrat" },
        Rule("\(edge)(\\d{1,3})/(\\d{1,3})\(end)(?!/)") { m in fraction(m) },
        Rule("(?<=(?:Ruf|ruf) )(11[02])(?= an\\b)") { digits($0[1]) },
        Rule("\(edge)(116 ?11[1-7]|116 ?123)\(end)(?! ?(?:€|%|Euro))") { digits($0[1]) },
        Rule("(?<=(?:die|Die|der|Notruf|Nummer) )(11[02])\(end)(?! ?(?:€|%|\\p{L}+(?:mal|en|er) ))") { digits($0[1]) },
        Rule("\(edge)(?:\\+\\d{2}|0)\\d{1,5}[ /-]?\\d{3,}(?:[ -]?\\d+)*\(end)") { digits($0[0]) },
    ]

    static func said(_ text: String) -> String { rules.reduce(text) { apply($1, to: $0) } }

    private static func apply(_ rule: Rule, to text: String) -> String {
        let source = text as NSString
        var said = ""
        var from = 0
        for match in rule.shape.matches(in: text, range: NSRange(location: 0, length: source.length)) {
            let groups = (0..<match.numberOfRanges).map { match.range(at: $0).location == NSNotFound ? "" : source.substring(with: match.range(at: $0)) }
            said += source.substring(with: NSRange(location: from, length: match.range.location - from)) + (rule.said(groups) ?? groups[0])
            from = match.range.location + match.range.length
        }
        return said + source.substring(from: from)
    }

    /// "3/4": drei Viertel. Two whole numbers too big for that are "12 durch 18".
    private static func fraction(_ m: [String]) -> String? {
        let names = [2: "halbe", 3: "Drittel", 4: "Viertel", 5: "Fünftel", 6: "Sechstel", 7: "Siebtel", 8: "Achtel", 9: "Neuntel", 10: "Zehntel"]
        guard let top = Int(m[1]), let under = Int(m[2]) else { return nil }
        guard let name = names[under] else { return "\(top) durch \(under)" }
        return top == 1 ? (under == 2 ? "ein halb" : "ein \(name)") : "\(top) \(name)"
    }

    private static func clock(_ m: [String]) -> String? {
        guard let hour = Int(m[1]), let minute = Int(m[2]), hour < 25, minute < 60 else { return nil }
        return "\(hour == 1 ? "ein" : String(hour)) Uhr" + (minute == 0 ? "" : " \(minute)")
    }

    private static func ordinal(_ number: Int, _ ending: String) -> String? {
        if (1..<firstOrdinals.count).contains(number) { return firstOrdinals[number] + ending }
        return tens[number / 10].map { ones[number % 10] + $0 + ending }
    }

    private static func digits(_ number: String) -> String {
        number.compactMap { $0 == "+" ? "plus" : $0.isNumber ? String($0) : nil }.joined(separator: " ")
    }
}
