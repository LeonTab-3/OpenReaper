import AVFoundation
import ReaperCore

/// Reaper's own voice: made and played inside the phone, without internet.
@MainActor
final class ReaperVoice {
    private static let patience = 2.0 // seconds after which a sound that never reports its end counts as over
    private static let mostReady = 12
    private static let format = AVAudioFormat(standardFormatWithSampleRate: Synthesizer.sampleRate, channels: 1)

    private struct Line: Hashable { let text: String; let speed: Double }
    private struct Sound { let id: Int; let samples: [Float]; let start: Date; let done: CheckedContinuation<Bool, Never> }

    private let synthesizer = Synthesizer(folder: Bundle.main.bundleURL.appendingPathComponent("Voice"))
    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private var ready: [Line: Task<[Float]?, Never>] = [:]
    private var playing: Sound?
    private var count = 0
    private var stops = 0

    init() {
        engine.attach(player)
        engine.connect(player, to: engine.mainMixerNode, format: Self.format)
        _ = NotificationCenter.default.addObserver(forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main) { [weak self] _ in
            Task { @MainActor in self?.goOn() }
        }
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

    /// Returns when the last word is over or cut off. False: this voice can't speak, use another.
    func speak(_ text: String, speed: Double) async -> Bool {
        let stop = stops
        let lines = VoiceScript.sentences(text).map { Line(text: $0, speed: speed) }
        let sounds = lines.map { make($0) }
        defer { lines.forEach { ready[$0] = nil } }
        for (i, sound) in sounds.enumerated() {
            let samples = await sound.value
            guard stop == stops else { return true }
            guard let samples, await play(samples) else {
                if i == 0 { return false }
                continue // the rest is still worth hearing
            }
            guard stop == stops else { return true }
        }
        return true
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
            if !begin(samples, done) { done.resume(returning: false) }
        }
    }

    private func begin(_ samples: [Float], _ done: CheckedContinuation<Bool, Never>) -> Bool {
        guard let buffer = Self.buffer(samples) else { return false }
        if !engine.isRunning {
            do { try engine.start() } catch { return false }
        }
        count += 1
        let id = count
        playing = Sound(id: id, samples: samples, start: Date(), done: done)
        Self.schedule(buffer, on: player) { [weak self] in self?.finish(id) }
        player.play()
        let seconds = Double(samples.count) / Synthesizer.sampleRate
        Task { [weak self] in
            try? await Task.sleep(for: .seconds(seconds + Self.patience))
            self?.finish(id)
        }
        return true
    }

    /// Headphones plugged in, or the microphone was on a moment ago: iOS stops the engine mid-word. The rest is played anew.
    private func goOn() {
        guard let cut = playing, !engine.isRunning else { return }
        playing = nil
        player.stop()
        let heard = max(0, Int(Date().timeIntervalSince(cut.start) * Synthesizer.sampleRate))
        let rest = Array(cut.samples.dropFirst(heard))
        if rest.isEmpty || !begin(rest, cut.done) { cut.done.resume(returning: true) }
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
