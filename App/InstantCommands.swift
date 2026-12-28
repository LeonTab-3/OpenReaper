import AVFoundation
import MediaPlayer
import UIKit
import ReaperCore

/// The instant commands (frontend/src/lib/commands.ts). `run` gives what Reaper says, or nil when the
/// iPhone can't do it: the sentence then goes to the AI.
@MainActor
final class InstantCommands {
    struct Request: Codable {
        let action: String
        var text: String?
        var number: Int?
        var hour: Int?
        var minute: Int?
        var lang: String?
        var date: String?
        /// "eventmove": when it is now.
        var from: String?
        var kind: String?
        var who: String?
        var days: [Int]?
        var place: String?
        /// An AI or a routine asks for it, not you.
        var careful: Bool?
        /// "later": what to do then.
        var steps: [Request]?
    }

    private static let day = 86_400
    private let reminders = Reminders()
    private let knob = VolumeKnob()
    private let shortcuts = Shortcuts()
    private let lists = Lists()
    init() { reminders.onTap = { [weak self] wanted in Task { await self?.runInFront(wanted) } } }

    /// The tap brings Reaper to the front, which takes iOS a moment.
    private func runInFront(_ wanted: Request) async {
        for _ in 0..<30 where UIApplication.shared.applicationState != .active { try? await Task.sleep(for: .milliseconds(100)) }
        guard UIApplication.shared.applicationState == .active else { return }
        let p = Phrases(code: wanted.lang)
        Hands.mayAsk = false
        defer { Hands.mayAsk = true }
        let said = await run(wanted) ?? p.say("That didn't work. Is the app installed?", "Das hat nicht geklappt. Ist die App installiert?")
        try? await Task.sleep(for: .seconds(1))
        // Still here: nothing opened, so you should hear why.
        if UIApplication.shared.applicationState == .active { await reminders.tell(said) }
    }

    /// No app may send later by itself. In time a message brings you what you dictated: a tap opens the chat with it.
    private func letter(_ r: Request, _ text: String, _ p: Phrases) async -> String? {
        guard let who = r.who, let parts = r.date.flatMap(Moment.parts), let date = Calendar.current.date(from: parts), date > Date(), !text.isEmpty else { return nil }
        let order = Request(action: "message", text: text, lang: r.lang, kind: r.kind, who: who)
        let rings = await reminders.ring(.reminder, title: p.say("Your message to \(who)", "Deine Nachricht an \(who)"), text: text, at: date, stop: "", order: order)
        if rings == .notAllowed { return Self.notAllowed(p) }
        let time = date.formatted(Date.FormatStyle(locale: Locale(identifier: p.say("en_US", "de_DE"))).hour().minute())
        let day = Calendar.current.isDateInToday(date) ? "" : p.say(" on \(p.day(date))", " am \(p.day(date))")
        return p.say("iOS lets nobody send later. So\(day) at \(time) I bring you the message to \(who), one tap opens it.", "Später senden lässt iOS keine App. Darum bringe ich dir die Nachricht an \(who)\(day) um \(time), ein Tipp öffnet sie fertig.")
    }

    /// "Call Max at six": then a message comes, and one tap does it.
    private func later(_ r: Request, _ label: String, _ p: Phrases) async -> String? {
        guard let order = r.steps?.first, order.steps == nil, let parts = r.date.flatMap(Moment.parts), let date = Calendar.current.date(from: parts), date > Date(), !label.isEmpty else { return nil }
        let rings = await reminders.ring(.reminder, title: p.say("Now: tap here and I do it", "Jetzt: Tipp hier, dann mache ich es"), text: label, at: date, stop: "", order: order)
        if rings == .notAllowed { return Self.notAllowed(p) }
        let clock = Calendar.current.dateComponents([.hour, .minute], from: date)
        let time = Calendar.current.isDateInToday(date) ? p.say("At ", "Um ") + p.clock(clock.hour ?? 0, clock.minute ?? 0) : p.say("On ", "Am ") + p.day(date)
        return p.say("\(time) I'll call for you: \(label). One tap does it.", "\(time) melde ich mich: \(label). Ein Tipp, und es passiert.")
    }

    let phone = PhoneActions()
    private var lightOut: Task<Void, Never>?
    /// iOS lets Reaper open another app only while Reaper itself is in front.
    private static let needsFront: Set<String> = ["open", "call", "playthis", "settings", "route", "web", "message", "shortcut", "lock", "sendplace", "findcar", "store"]

    func run(_ r: Request) async -> String? {
        let p = Phrases(code: r.lang)
        PeopleActions.forgetChoices()
        if r.action != "confirm" {
            Hands.forget()
            Appointments.forget()
        }
        let text = (r.text ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        if r.action == "open", AppLinks.find(text) == nil { return nil } // no promise for an app it doesn't know
        if Self.needsFront.contains(r.action), UIApplication.shared.applicationState == .background {
            guard await reminders.offer(r, title: p.say("Tap here", "Tipp hier"), text: p.say("Then I do it at once.", "Dann mache ich es sofort.")) else { return Self.notAllowed(p) }
            return p.say("iOS only lets me do that from the front. Tap the message on your screen.", "Das lässt iOS mich nur von vorne machen. Tipp auf die Nachricht auf deinem Bildschirm.")
        }
        switch r.action {
        case "alarm", "remindat", "every":
            guard let hour = r.hour, let minute = r.minute, (0...23).contains(hour), (0...59).contains(minute) else { return nil }
            let days = (r.days ?? []).filter { (1...7).contains($0) }
            return await ring(atHour: hour, minute, days: days, text: text, isAlarm: r.action == "alarm", p)
        case "shift": return await shift(r, p)
        case "cancel", "pending":
            guard let kind = Pending.Kind(rawValue: r.kind ?? "") else { return nil }
            return r.action == "cancel" ? await cancel(kind, r, text: text, p) : await pending(kind, p)
        case "timer", "remindin":
            guard let seconds = r.number, (1...Self.day).contains(seconds) else { return nil }
            return await ring(in: seconds, text: text, isTimer: r.action == "timer", p)
        case "remindon":
            guard let parts = r.date.flatMap(Moment.parts), let date = Calendar.current.date(from: parts), date > Date(), !text.isEmpty else { return nil }
            let rings = await reminders.ring(.reminder, title: p.say("Reminder", "Erinnerung"), text: text, at: date, stop: "")
            if rings == .notAllowed { return Self.notAllowed(p) }
            return p.say("I'll remind you on \(p.day(date)): \(text).", "Ich erinnere dich am \(p.day(date)): \(text).")
        case "letterat": return await letter(r, text, p)
        case "later": return await later(r, text, p)
        case "pause", "play", "next", "previous", "restart": return await music(r.action, p)
        case "louder", "quieter", "volume": return await volume(r, p)
        case "torch": return torch(on: r.number == 1, percent: r.kind.flatMap(Int.init), for: Int(text), p)
        case "battery": return battery(p)
        case "todo": return await lists.add(text, shopping: r.kind == "shopping", p)
        case "todoclear": return await lists.clear(p)
        case "radio": return await Radio.shared.play(text, p)
        case "radiooff":
            guard Radio.shared.isWanted else { return p.say("The radio is off already.", "Das Radio ist schon aus.") }
            Radio.shared.stop()
            return p.say("Radio off.", "Radio aus.")
        case "playing": return playing(p)
        case "tododone": return await lists.done(text, p)
        case "remindplace": return await lists.remind(text, at: r.place ?? "", whenLeaving: r.kind == "leave", p)
        case "todos": return await lists.read(shopping: r.kind == "shopping", p)
        case "lock": return Hands.lock(p)
        case "eventwhen": return await Appointments.when(text, p)
        case "eventdrop", "eventmove": return await Appointments.ask(r, text, p)
        case "compass": return await Compass.said(p)
        case "confirm" where Appointments.isAsking: return Appointments.answer(yes: r.number == 1, p)
        case "confirm": return await Hands.answer(yes: r.number == 1, p)
        case "shortcut": return await shortcuts.run(text, isSwitch: r.kind == "switch", p)
        case "settings": return await openSettings(text, p)
        case "open":
            guard let app = AppLinks.find(text), await UIApplication.shared.open(app.url) else { return nil }
            return p.say("Opening \(app.name).", "Ich öffne \(app.name).")
        case "call":
            if r.who != nil { return await callWho(r, text: text, p) }
            guard let url = PhoneNumber.url(text), await UIApplication.shared.open(url) else { return nil }
            return p.say("Press call when you're ready.", "Tipp auf Anrufen, wenn du so weit bist.")
        case "playthis":
            if r.kind == "spotify", !text.isEmpty, let url = OutLinks.spotify(text), await UIApplication.shared.open(url) {
                return p.say("Here is \(text) on Spotify.", "Hier ist \(text) auf Spotify.")
            }
            guard !text.isEmpty, let url = Self.youtube(text), await UIApplication.shared.open(url) else { return nil }
            return p.say("Here is \(text) on YouTube.", "Hier ist \(text) auf YouTube.")
        case "store":
            guard let url = OutLinks.store(text), await UIApplication.shared.open(url) else { return nil }
            return p.say("Here is \(text) in the App Store.", "Hier ist \(text) im App Store.")
        case "message" where r.who != nil && r.kind != "mail": return await PeopleActions.run(r, text: text, p)
        case "whereami", "park", "findcar", "sendplace": return await Whereabouts.run(r, p)
        case "contact", "addcontact", "nickname": return await PeopleActions.run(r, text: text, p)
        default: return await phone.run(r, text: text, p)
        }
    }

    /// "Ruf Mama und Papa an": Mama now, and a message on the screen that brings you to Papa.
    private func callWho(_ r: Request, text: String, _ p: Phrases) async -> String? {
        let said = await PeopleActions.run(r, text: text, p)
        guard let said, let next = PeopleActions.later, PeopleActions.choices.isEmpty else { return said }
        var order = r
        order.who = next
        order.text = next
        guard await reminders.offer(order, title: p.say("Next: \(next)", "Danach: \(next)"), text: p.say("Tap when you have hung up.", "Tipp hier, wenn du aufgelegt hast.")) else { return said }
        return said + p.say(" After that, tap the message for \(next).", " Danach tippst du auf die Mitteilung für \(next).")
    }

    private static func youtube(_ what: String) -> URL? {
        var page = URLComponents(string: "https://www.youtube.com/results")
        page?.queryItems = [URLQueryItem(name: "search_query", value: String(what.prefix(100)))]
        return page?.url
    }

    // MARK: Alarms, timers, reminders
    private func ring(atHour hour: Int, _ minute: Int, days: [Int] = [], text: String, isAlarm: Bool, _ p: Phrases) async -> String? {
        guard let next = Calendar.current.nextDate(after: Date(), matching: DateComponents(hour: hour, minute: minute, second: 0), matchingPolicy: .nextTime) else { return nil }
        let title = isAlarm ? p.say("Alarm", "Wecker") : p.say("Reminder", "Erinnerung")
        let time = days.isEmpty ? p.clock(hour, minute) : "\(p.repeating(days)), \(p.clock(hour, minute))"
        let rings = await reminders.ring(isAlarm ? .alarm : .reminder, title: title, text: text, at: next, days: days, stop: p.say("Stop", "Stopp"))
        if rings == .notAllowed { return Self.notAllowed(p) }
        if !isAlarm {
            return days.isEmpty ? p.say("I'll remind you at \(time): \(text).", "Ich erinnere dich um \(time): \(text).") : p.say("I'll remind you \(time): \(text).", "Ich erinnere dich \(time): \(text).")
        }
        let set = days.isEmpty ? p.say("Alarm set for \(time).", "Wecker auf \(time) gestellt.") : p.say("Alarm set: \(time).", "Wecker gestellt: \(time).")
        return rings == .asAlarm ? set : set + p.say(" It comes as a notification, so keep silent mode off.", " Er kommt als Mitteilung, also lass den Ton an.")
    }

    private func ring(in seconds: Int, text: String, isTimer: Bool, _ p: Phrases) async -> String {
        let up = p.say("Time's up", "Zeit ist um")
        let title = isTimer ? (text.isEmpty ? up : "\(up): \(text)") : p.say("Reminder", "Erinnerung")
        let span = p.span(seconds)
        let at = Date().addingTimeInterval(TimeInterval(seconds))
        let rings = await reminders.ring(isTimer ? .timer : .reminder, title: title, text: isTimer && text.isEmpty ? span : text, at: at, stop: p.say("Stop", "Stopp"))
        if rings == .notAllowed { return Self.notAllowed(p) }
        return isTimer
            ? p.say("Timer started: \(span)\(text.isEmpty ? "" : ", for \(text)").", "Timer läuft: \(span)\(text.isEmpty ? "" : ", für \(text)").")
            : p.say("I'll remind you in \(span): \(text).", "Ich erinnere dich in \(span): \(text).")
    }

    /// "Is my alarm on?"
    private func pending(_ kind: Pending.Kind, _ p: Phrases) async -> String {
        let due = PendingRules.due(await reminders.pending(), kind)
        if due.isEmpty { return Self.nothing(kind, p) }
        return Self.list(due, p) + "."
    }

    /// "Five minutes more", "the alarm an hour later". Only when there is no doubt which one.
    private func shift(_ r: Request, _ p: Phrases) async -> String? {
        guard let kind = Pending.Kind(rawValue: r.kind ?? "") else { return nil }
        let clock = r.hour.map { DateComponents(hour: $0, minute: r.minute ?? 0) }
        if let clock { guard (0...23).contains(clock.hour ?? -1), (0...59).contains(clock.minute ?? -1) else { return nil } }
        guard clock != nil || r.number.map({ $0 != 0 && abs($0) <= Self.day }) == true else { return nil }
        let due = PendingRules.due(await reminders.pending(), kind)
        guard let one = due.first else { return Self.nothing(kind, p) }
        guard due.count == 1, one.days.isEmpty else { return p.say("There are several: \(Self.list(due, p)). Delete the one and set it anew.", "Da bin ich nicht sicher: \(Self.list(due, p)). Lösch den einen und stell ihn neu.") }
        // "Verschieb den Wecker auf 7": the next time the clock shows that.
        guard let at = clock.map({ Calendar.current.nextDate(after: Date(), matching: $0, matchingPolicy: .nextTime) }) ?? one.at.addingTimeInterval(TimeInterval(r.number ?? 0)) else { return nil }
        guard at.timeIntervalSinceNow >= 1 else { return p.say("That would be over already.", "Dann wäre er schon vorbei.") }
        reminders.cancel([one])
        let title = kind == .timer ? p.say("Time's up", "Zeit ist um") : p.say("Alarm", "Wecker")
        if await reminders.ring(kind, title: title, text: one.text, at: at, stop: p.say("Stop", "Stopp")) == .notAllowed { return Self.notAllowed(p) }
        if kind == .timer {
            let left = p.span(max(1, Int(at.timeIntervalSinceNow.rounded())))
            return p.say("Timer: \(left) left.", "Timer läuft noch \(left).")
        }
        let shown = Calendar.current.dateComponents([.hour, .minute], from: at)
        let time = p.clock(shown.hour ?? 0, shown.minute ?? 0)
        return p.say("Alarm set for \(time).", "Wecker auf \(time) gestellt.")
    }

    private func cancel(_ kind: Pending.Kind, _ r: Request, text: String, _ p: Phrases) async -> String {
        switch PendingRules.choose(await reminders.pending(), kind, everything: r.number == 1, except: r.number == 2, hour: r.hour, minute: r.minute, text: text) {
        case .nothing: return Self.nothing(kind, p)
        case .which(let some): return p.say("There are several: \(Self.list(some, p)). Tell me which one, or say all.", "Da sind mehrere: \(Self.list(some, p)). Sag mir welchen, oder sag alle.")
        case .these(let gone):
            reminders.cancel(gone)
            return p.say("Deleted: ", "Gelöscht: ") + (kind == .timer ? p.say("the timer", "Timer") : Self.list(gone, p)) + "."
        }
    }

    private static func list(_ some: [Pending], _ p: Phrases) -> String {
        some.prefix(5).map { p.pending($0) }.joined(separator: "; ")
    }

    private static func nothing(_ kind: Pending.Kind, _ p: Phrases) -> String {
        switch kind {
        case .alarm: return p.say("I have no alarm like that.", "So einen Wecker habe ich nicht gestellt. Die aus der Uhr-App sehe ich nicht.")
        case .timer: return p.say("No timer is running.", "Bei mir läuft kein Timer.")
        case .reminder: return p.say("I have no reminder like that.", "So eine Erinnerung habe ich nicht.")
        }
    }

    private static func notAllowed(_ p: Phrases) -> String {
        p.say("Please allow notifications for Reaper in the Settings app first.", "Bitte erlaube Reaper zuerst Mitteilungen in den Einstellungen.")
    }

    // MARK: Music
    private func playing(_ p: Phrases) -> String {
        if let radio = Radio.shared.playing(p) { return radio }
        let player = MPMusicPlayerController.systemMusicPlayer
        if MPMediaLibrary.authorizationStatus() == .authorized, player.playbackState == .playing, let song = player.nowPlayingItem?.title {
            let by = player.nowPlayingItem?.artist.map { p.say(" by \($0)", " von \($0)") } ?? ""
            return p.say("That is \(song)\(by).", "Das ist \(song)\(by).")
        }
        return p.say("I only see songs from Apple Music and my radio. For the rest ask Siri: what song is this?", "Ich sehe nur Lieder aus Apple Music und aus meinem Radio. Sonst frag Siri: Welches Lied ist das?")
    }

    /// Nil when it isn't about Reaper's own radio.
    private func radio(_ action: String, _ p: Phrases) async -> String? {
        let radio = Radio.shared
        switch action {
        case "pause" where radio.isWanted:
            radio.stop()
            return p.say("Paused.", "Pausiert.")
        case "play" where !radio.isOn && !AudioSession.isMusicPlaying && radio.station != nil:
            return await radio.resume() ? p.say("Playing.", "Läuft.") : nil
        case "next" where radio.isOn, "previous" where radio.isOn, "restart" where radio.isOn:
            return p.say("The radio picks the songs. Name me another station.", "Beim Radio bestimmt der Sender die Lieder. Sag mir einfach einen anderen Sender.")
        default: return nil
        }
    }

    private func music(_ action: String, _ p: Phrases) async -> String {
        if let said = await radio(action, p) { return said }
        if action == "pause" {
            guard AudioSession.isMusicPlaying else { return p.say("Nothing is playing.", "Es läuft gerade nichts.") }
            do { try AudioSession.pauseOthers() } catch { return p.say("I couldn't pause it. Please pause it in its app.", "Das ging nicht. Bitte pausiere es in der App.") }
            return p.say("Paused.", "Pausiert.")
        }
        // Whatever plays, Spotify too: a shortcut may steer it.
        if Hands.isReady, MPMusicPlayerController.systemMusicPlayer.nowPlayingItem == nil, UIApplication.shared.applicationState == .active {
            AudioSession.letOthersPlay()
            let step = ["previous", "restart"].contains(action) ? "back" : action
            if await Hands.use(.media(step, code: Hands.code)) == .done { return p.say("Done.", "Mach ich.") }
        }
        // iOS lets other apps steer Apple Music only.
        guard await MPMediaLibrary.requestAuthorization() == .authorized else {
            return p.say("Please allow Reaper to use Apple Music in the Settings app.", "Bitte erlaube Reaper Apple Music in den Einstellungen.")
        }
        let player = MPMusicPlayerController.systemMusicPlayer
        guard player.nowPlayingItem != nil else {
            return p.say("On the iPhone I can only control Apple Music, and nothing is loaded there.", "Auf dem iPhone kann ich nur Apple Music steuern, und dort ist nichts geladen.")
        }
        AudioSession.letOthersPlay()
        switch action {
        case "next": player.skipToNextItem()
        case "previous": player.skipToPreviousItem()
        case "restart": player.skipToBeginning()
        default: player.play()
        }
        return action == "next" ? p.say("Next one.", "Nächstes Lied.") : action == "previous" ? p.say("The one before.", "Das Lied davor.") : p.say("Playing.", "Läuft.")
    }

    private func volume(_ r: Request, _ p: Phrases) async -> String? {
        let step: Float = 0.12
        let change: (Float) -> Float
        switch r.action {
        case "louder": change = { $0 + step }
        case "quieter": change = { $0 - step }
        default:
            guard let percent = r.number, (0...100).contains(percent) else { return nil }
            change = { _ in Float(percent) / 100 }
        }
        guard let level = await knob.turn(change) else { return p.say("Please use the volume buttons.", "Bitte nimm die Lautstärketasten.") }
        switch r.action {
        case "louder": return p.say("Louder.", "Lauter.")
        case "quieter": return p.say("Quieter.", "Leiser.")
        default:
            let percent = Int((level * 100).rounded())
            return percent == 0 ? p.say("Muted.", "Stumm.") : p.say("Volume \(percent) percent.", "Lautstärke \(percent) Prozent.")
        }
    }

    // MARK: The phone itself
    private static let longestLight = 600

    /// `seconds`: after that it goes out by itself.
    private func torch(on: Bool, percent: Int?, for seconds: Int?, _ p: Phrases) -> String {
        lightOut?.cancel()
        let said = torch(on: on, percent: percent, p)
        guard on, let seconds, (1...Self.longestLight).contains(seconds) else { return said }
        lightOut = Task { [weak self] in
            try? await Task.sleep(for: .seconds(seconds))
            if !Task.isCancelled { _ = self?.torch(on: false, p) }
        }
        return said
    }

    private func torch(on: Bool, percent: Int? = nil, _ p: Phrases) -> String {
        guard let camera = AVCaptureDevice.default(for: .video), camera.hasTorch else { return p.say("This phone has no flashlight.", "Dieses Gerät hat keine Taschenlampe.") }
        do {
            try camera.lockForConfiguration()
            defer { camera.unlockForConfiguration() }
            guard camera.isTorchModeSupported(on ? .on : .off), !on || camera.isTorchAvailable else { throw Refusal("busy") }
            if on, let percent, (1..<100).contains(percent) {
                try camera.setTorchModeOn(level: Float(percent) / 100)
                return p.say("Flashlight at \(percent) percent.", "Taschenlampe auf \(percent) Prozent.")
            }
            camera.torchMode = on ? .on : .off
        } catch {
            return p.say("The camera is busy, so I can't switch the flashlight.", "Die Kamera ist belegt, darum geht die Taschenlampe gerade nicht.")
        }
        return on ? p.say("Flashlight on.", "Taschenlampe an.") : p.say("Flashlight off.", "Taschenlampe aus.")
    }

    private func battery(_ p: Phrases) -> String {
        let device = UIDevice.current
        device.isBatteryMonitoringEnabled = true
        guard device.batteryLevel >= 0 else { return p.say("I can't read the battery here.", "Ich kann den Akku hier nicht ablesen.") }
        let percent = Int((device.batteryLevel * 100).rounded())
        let charging = device.batteryState == .charging || device.batteryState == .full
        return p.say("Your battery is at \(percent) percent\(charging ? ", and charging" : "").", "Dein Akku ist bei \(percent) Prozent\(charging ? " und lädt" : "").")
    }

    /// Apple lets an app open only its own page there.
    private func openSettings(_ page: String, _ p: Phrases) async -> String? {
        guard let url = URL(string: UIApplication.openSettingsURLString), await UIApplication.shared.open(url) else { return nil }
        if page == "main" { return p.say("Opening settings.", "Ich öffne die Einstellungen.") }
        return p.say("The iPhone only lets me open my own settings page. Tap back there to reach the others.", "Das iPhone lässt mich nur meine eigene Seite öffnen. Tipp dort auf Zurück für den Rest.")
    }
}
