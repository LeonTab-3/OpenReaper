import AVFoundation
import ReaperCore

/// Reaper's own voice: made and played inside the phone, without internet.
@MainActor
final class ReaperVoice {
    private static let patience = 2.0 // seconds after which a sound that never reports its end counts as over
    private static let firstLook = 0.6 // seconds after which something has to be heard
    private static let mostReady = 12
    private static let format = AVAudioFormat(standardFormatWithSampleRate: Synthesizer.sampleRate, channels: 1)

    private struct Line: Hashable { let text: String; let speed: Double }
    private struct Sound { let id: Int; let samples: [Float]; let start: Date; let tries: Int; let done: CheckedContinuation<Bool, Never> }

    private let synthesizer = Synthesizer(folder: Bundle.main.bundleURL.appendingPathComponent("Voice"))
    private var engine = AVAudioEngine()
    private var player = AVAudioPlayerNode()
    private var ready: [Line: Task<[Float]?, Never>] = [:]
    private var playing: Sound?
    private var count = 0
    private var stops = 0

    init() {
        wire()
        _ = NotificationCenter.default.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: .main) { [weak self] note in
            let changed = note.object as? AVAudioEngine
            MainActor.assumeIsolated { if let self, let changed, changed === self.engine, !changed.isRunning { self.goOn() } }
        }
    }

    private func wire() {
        engine.attach(player)
        engine.connect(player, to: engine.mainMixerNode, format: Self.format)
    }

    /// An old engine can keep the speaker of before, and then plays into nothing.
    private func renew() {
        player.stop()
        engine.stop()
        engine = AVAudioEngine()
        player = AVAudioPlayerNode()
        wire()
    }

    /// Loads the voice before the first word is needed.
    func warm() {
        let hello = make(Line(text: "Ja, Boss?", speed: 1))
        #if DEBUG // scripts/run-simulator.sh looks for it
        let start = Date()
        Task {
            let samples = await hello.value
            PageErrors.note(samples.map { "Reaper's voice is ready: \($0.count) samples after \(Date().timeIntervalSince(start)) s" } ?? "Reaper's voice is missing")
        }
        #else
        _ = hello
        #endif
    }

    /// Makes the sound ahead, so it plays the moment its turn comes.
    func prepare(_ text: String, speed: Double) {
        VoiceScript.sentences(text).forEach { _ = make(Line(text: $0, speed: speed)) }
    }

    /// Returns when the last word is over or you cut it off: nil. Else the words that could not be heard, for another voice.
    func speak(_ text: String, speed: Double) async -> String? {
        let stop = stops
        let lines = VoiceScript.sentences(text).map { Line(text: $0, speed: speed) }
        let sounds = lines.map { make($0) }
        defer { lines.forEach { ready[$0] = nil } }
        for (i, sound) in sounds.enumerated() {
            let samples = await sound.value
            guard stop == stops else { return nil }
            var isHeard = false
            if let samples { isHeard = await play(samples) }
            guard stop == stops else { return nil }
            if !isHeard { return lines[i...].map(\.text).joined(separator: " ") }
        }
        return nil
    }

    func stop() {
        stops += 1
        ready.values.forEach { $0.cancel() }
        ready = [:]
        player.stop()
        finish(count)
        engine.stop()
    }

    /// Gives the speaker back: iOS lets your music go on only when nothing here runs. The next word starts it again.
    func rest() {
        if playing == nil { engine.stop() }
    }

    private func make(_ line: Line) -> Task<[Float]?, Never> {
        if let known = ready[line] { return known }
        if ready.count >= Self.mostReady { ready = [:] } // prepared but never said
        let task = Task.detached(priority: .userInitiated) { [synthesizer] () -> [Float]? in
            guard !Task.isCancelled, let plain = await synthesizer.samples(line.text, speed: line.speed) else { return nil }
            return VoiceEffect.reaper(plain, sampleRate: Synthesizer.sampleRate)
        }
        ready[line] = task
        return task
    }

    /// Returns when the sound is over. False: nothing can be heard.
    private func play(_ samples: [Float]) async -> Bool {
        finish(count) // one sound at a time
        return await withCheckedContinuation { done in
            if !begin(samples, done, tries: 1) { done.resume(returning: false) }
        }
    }

    private func begin(_ samples: [Float], _ done: CheckedContinuation<Bool, Never>, tries: Int) -> Bool {
        guard let buffer = Self.buffer(samples) else { return false }
        if !engine.isRunning {
            do { try engine.start() } catch {
                renew()
                do { try engine.start() } catch { return false }
            }
        }
        count += 1
        let id = count
        playing = Sound(id: id, samples: samples, start: Date(), tries: tries, done: done)
        Self.schedule(buffer, on: player) { [weak self] in self?.ended(id) }
        player.play()
        let seconds = Double(samples.count) / Synthesizer.sampleRate
        Task { [weak self] in
            try? await Task.sleep(for: .seconds(Self.firstLook))
            self?.look(id)
            try? await Task.sleep(for: .seconds(seconds + Self.patience))
            self?.finish(id)
        }
        return true
    }

    /// iOS says the sound is over. Too early means it was cut off, and hardly anybody heard it.
    private func ended(_ id: Int) {
        guard let now = playing, now.id == id else { return }
        let isCut = SoundRules.isCut(after: Date().timeIntervalSince(now.start), of: Double(now.samples.count) / Synthesizer.sampleRate)
        isCut ? goOn() : finish(id)
    }

    /// The engine runs, but does the player move? If not, it starts anew from the first word.
    private func look(_ id: Int) {
        guard let now = playing, now.id == id else { return }
        let time = player.lastRenderTime.flatMap { $0.isSampleTimeValid ? player.playerTime(forNodeTime: $0) : nil }
        if !engine.isRunning || (time?.sampleTime ?? 0) <= 0 { goOn(fromStart: true) }
    }

    /// Headphones plugged in, or the microphone was on a moment ago: iOS stops the engine mid-word. The rest is played anew.
    private func goOn(fromStart: Bool = false) {
        guard let cut = playing else { return }
        playing = nil
        renew()
        let heard = fromStart ? 0 : SoundRules.resume(after: Date().timeIntervalSince(cut.start), sampleRate: Synthesizer.sampleRate)
        let rest = Array(cut.samples.dropFirst(heard))
        if rest.isEmpty { return cut.done.resume(returning: true) }
        if cut.tries >= SoundRules.mostTries || !begin(rest, cut.done, tries: cut.tries + 1) { cut.done.resume(returning: false) }
    }

    private func finish(_ id: Int) {
        guard let now = playing, now.id == id else { return }
        playing = nil
        now.done.resume(returning: true)
    }

    private static func buffer(_ samples: [Float]) -> AVAudioPCMBuffer? {
        guard let format, let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(samples.count)),
              let channel = buffer.floatChannelData?[0] else { return nil }
        samples.withUnsafeBufferPointer { if let first = $0.baseAddress { channel.update(from: first, count: samples.count) } }
        buffer.frameLength = AVAudioFrameCount(samples.count)
        return buffer
    }

    /// iOS reports the end on a thread of its own, so nothing here touches the class.
    private nonisolated static func schedule(_ buffer: AVAudioPCMBuffer, on player: AVAudioPlayerNode, over: @escaping @MainActor () -> Void) {
        player.scheduleBuffer(buffer, at: nil, options: [], completionCallbackType: .dataPlayedBack) { _ in
            Task { @MainActor in over() }
        }
    }
}
