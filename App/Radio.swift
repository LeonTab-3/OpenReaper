import AVFoundation
import MediaPlayer
import ReaperCore

/// Internet radio inside Reaper: "Spiel 1LIVE". It goes on behind other apps and with the screen off.
@MainActor
final class Radio: NSObject {
    static let shared = Radio()
    /// The open station directory. The second one helps when the first is down.
    private static let directories = ["de1.api.radio-browser.info", "de2.api.radio-browser.info", "all.api.radio-browser.info"]
    private static let lastKey = "reaper.radio"
    private static let patience = 50 // tenths of a second until a station has to be heard
    private static let breath: Duration = .seconds(3)
    private static let mostRetries = 5
    private static let whileWaiting: Float = 0.4 // hands-free Reaper has to hear you over it
    private static let whileTalking: Float = 0.08

    private(set) var station: RadioRules.Station?
    private(set) var isOn = false
    private var title: String?
    private var player: AVPlayer?
    private var watchers: [NSObjectProtocol] = []
    private var retry: Task<Void, Never>?
    private(set) var isWanted = false // you asked for it, also while the net is gone
    private var hasButtons = false

    private override init() {
        super.init()
        let center = NotificationCenter.default
        for name in [Notification.Name.AVPlayerItemFailedToPlayToEndTime, .AVPlayerItemPlaybackStalled, .AVPlayerItemDidPlayToEndTime] {
            watchers.append(center.addObserver(forName: name, object: nil, queue: .main) { [weak self] note in
                let item = note.object as? AVPlayerItem
                MainActor.assumeIsolated { if let self, let item, item === self.player?.currentItem { self.again() } }
            })
        }
        watchers.append(center.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
            let kind = (note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt).flatMap(AVAudioSession.InterruptionType.init)
            MainActor.assumeIsolated { if kind == .ended { self?.again() } } // a call is over
        })
    }

    /// Pause and play on the lock screen and the headphones.
    private func addButtons() {
        guard !hasButtons else { return }
        hasButtons = true
        let remote = MPRemoteCommandCenter.shared()
        remote.pauseCommand.addTarget { [weak self] _ in Task { @MainActor in self?.stop() }; return .success }
        remote.playCommand.addTarget { [weak self] _ in Task { @MainActor in _ = await self?.resume() }; return .success }
    }

    // MARK: What you can say
    func play(_ said: String, _ p: Phrases) async -> String {
        retry?.cancel()
        retry = nil
        isWanted = true
        if said.isEmpty, let last = Self.last, await start(last) { return p.say("Here is \(last.name).", "Hier ist \(last.name).") }
        let name = said.isEmpty ? RadioRules.usual : said
        guard let found = await find(name) else {
            isWanted = false
            return p.say("I need the internet for the radio.", "Fürs Radio brauche ich Internet.")
        }
        for one in found {
            guard isWanted else { return p.say("Radio off.", "Radio aus.") } // you changed your mind meanwhile
            guard await start(one) else { continue }
            UserDefaults.standard.set(try? JSONEncoder().encode(one), forKey: Self.lastKey)
            return p.say("Here is \(one.name).", "Hier ist \(one.name).")
        }
        isWanted = false
        return p.say("I found no station called \(name).", "Einen Sender namens \(name) habe ich nicht gefunden.")
    }

    /// What is playing, or nil when the radio is off.
    func playing(_ p: Phrases) -> String? {
        guard isOn, let station else { return nil }
        guard let title, !title.isEmpty else { return p.say("\(station.name) is on. The station doesn't tell the song.", "Es läuft \(station.name). Welches Lied, verrät der Sender nicht.") }
        return p.say("On \(station.name): \(title).", "Auf \(station.name): \(title).")
    }

    func stop() {
        isWanted = false
        retry?.cancel()
        retry = nil
        guard isOn else { return }
        isOn = false
        player?.pause()
        player = nil
        MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
        AudioSession.release()
    }

    /// The station you switched off last. False when there is none, or it can't be reached.
    func resume() async -> Bool {
        guard !isOn, let station else { return false }
        isWanted = true
        return await start(station)
    }

    // MARK: Beside Reaper's own voice and ears
    enum Beside { case nobody, waiting, talking }
    func fade(_ beside: Beside) {
        player?.volume = beside == .nobody ? 1 : beside == .waiting ? Self.whileWaiting : Self.whileTalking
    }

    // MARK: Inside
    private static var last: RadioRules.Station? {
        UserDefaults.standard.data(forKey: lastKey).flatMap { try? JSONDecoder().decode(RadioRules.Station.self, from: $0) }
    }

    /// Nil when no directory answers.
    private func find(_ name: String) async -> [RadioRules.Station]? {
        var isReached = false
        for host in Self.directories {
            for spelling in RadioRules.spellings(of: name) {
                guard let url = RadioRules.search(spelling, at: host) else { continue }
                var request = URLRequest(url: url, timeoutInterval: 6)
                request.setValue("Reaper/1.0", forHTTPHeaderField: "User-Agent")
                guard let (data, answer) = try? await URLSession.shared.data(for: request), (answer as? HTTPURLResponse)?.statusCode == 200 else { break }
                isReached = true
                let found = RadioRules.stations(in: data, called: spelling)
                if !found.isEmpty { return found }
            }
            if isReached { return [] }
        }
        return nil
    }

    /// True once it is really heard.
    private func start(_ one: RadioRules.Station) async -> Bool {
        player?.pause()
        let item = AVPlayerItem(url: one.url)
        let songs = AVPlayerItemMetadataOutput(identifiers: nil)
        songs.setDelegate(self, queue: .main)
        item.add(songs)
        let new = AVPlayer(playerItem: item)
        player = new
        title = nil
        isOn = true
        guard (try? AudioSession.pauseOthers()) != nil else { give(up: new); return false }
        addButtons()
        new.play()
        for _ in 0..<Self.patience {
            guard player === new else { return false } // you switched it off, or to another one
            if new.timeControlStatus == .playing {
                station = one
                show()
                return true
            }
            if item.status == .failed { break }
            try? await Task.sleep(for: .milliseconds(100))
        }
        give(up: new)
        return false
    }

    private func give(up tried: AVPlayer) {
        guard player === tried else { return }
        tried.pause()
        player = nil
        isOn = false
        AudioSession.release()
    }

    /// The net was gone for a moment, or a call came: the station plays on.
    private func again() {
        guard isWanted, let station, retry == nil else { return }
        retry = Task { [weak self] in
            for _ in 0..<Self.mostRetries {
                try? await Task.sleep(for: Self.breath)
                guard !Task.isCancelled, let self, self.isWanted, self.station == station else { return }
                if self.player?.timeControlStatus == .playing { break }
                if await self.start(station) { break }
            }
            if !Task.isCancelled { self?.retry = nil }
        }
    }

    /// The lock screen.
    private func show() {
        guard let station else { return }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = [
            MPMediaItemPropertyTitle: title ?? station.name, MPMediaItemPropertyArtist: station.name, MPNowPlayingInfoPropertyIsLiveStream: true, MPNowPlayingInfoPropertyPlaybackRate: 1.0,
        ]
    }

    private func heard(_ song: String) {
        title = song.trimmingCharacters(in: CharacterSet(charactersIn: " -\n"))
        if isOn { show() }
    }
}

extension Radio: AVPlayerItemMetadataOutputPushDelegate {
    nonisolated func metadataOutput(_ output: AVPlayerItemMetadataOutput, didOutputTimedMetadataGroups groups: [AVTimedMetadataGroup], from track: AVPlayerItemTrack?) {
        guard let item = groups.last?.items.first else { return }
        Task { @MainActor in
            guard let song = try? await item.load(.stringValue) else { return }
            self.heard(song)
        }
    }
}
