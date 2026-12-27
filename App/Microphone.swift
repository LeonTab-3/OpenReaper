import AVFoundation
import Speech
import ReaperCore

/// The microphone. Hands-free it stays on, also between two sentences: iOS lets no app switch it on again in the background.
@MainActor
final class Microphone {
    /// Hears what comes in on iOS's audio thread and hands it on.
    private final class Feed: @unchecked Sendable {
        private static let remembered = 1.2 // seconds from before the talking was noticed, or its first word would be missing
        private let lock = NSLock()
        private var request: SFSpeechAudioBufferRecognitionRequest?
        private var gate: SpeechGate?
        private var recent: [AVAudioPCMBuffer] = []
        private var onSpeech: (@Sendable () -> Void)?

        func send(to request: SFSpeechAudioBufferRecognitionRequest?) {
            lock.withLock {
                self.request = request
                if let request { recent.forEach(request.append) }
                recent = []
                gate = nil
                onSpeech = nil
            }
        }

        func watch(_ onSpeech: @escaping @Sendable () -> Void) {
            lock.withLock {
                request = nil
                gate = SpeechGate()
                self.onSpeech = onSpeech
            }
        }

        func take(_ buffer: AVAudioPCMBuffer) {
            let speech: (@Sendable () -> Void)? = lock.withLock {
                if let request {
                    request.append(buffer)
                    return nil
                }
                guard gate != nil else { return nil }
                recent.append(buffer)
                let seconds = Self.seconds(buffer)
                if recent.map(Self.seconds).reduce(0, +) > Self.remembered { recent.removeFirst() }
                guard gate?.opens(level: Self.level(buffer), seconds: seconds) == true else { return nil }
                defer { onSpeech = nil } // once is enough
                return onSpeech
            }
            speech?()
        }

        private static func seconds(_ buffer: AVAudioPCMBuffer) -> Double { Double(buffer.frameLength) / buffer.format.sampleRate }

        private static func level(_ buffer: AVAudioPCMBuffer) -> Float {
            guard let samples = buffer.floatChannelData?[0], buffer.frameLength > 0 else { return 0 }
            let all = UnsafeBufferPointer(start: samples, count: Int(buffer.frameLength))
            return (all.reduce(0) { $0 + $1 * $1 } / Float(all.count)).squareRoot()
        }
    }

    private var engine: AVAudioEngine?
    private let feed = Feed()
    private var watchers: [NSObjectProtocol] = []
    private static let mostTries = 6
    private static let breath: Duration = .seconds(2)
    private var isWanted = false // it was on, and nobody switched it off
    private var retry: Task<Void, Never>?
    /// It should hear and doesn't.
    var isDeaf: Bool { isWanted && engine?.isRunning != true }
    /// It was on and iOS took it away, for a phone call for example, and doesn't give it back.
    var onLost: (() -> Void)?

    init() {
        let center = NotificationCenter.default
        watchers = [
            center.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: .main) { [weak self] note in
                let changed = note.object as? AVAudioEngine
                MainActor.assumeIsolated { if let self, let changed, changed === self.engine { self.again() } }
            },
            center.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] note in
                let kind = (note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt).flatMap(AVAudioSession.InterruptionType.init)
                MainActor.assumeIsolated { if kind == .ended { self?.again() } }
            },
            center.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: nil, queue: .main) { [weak self] _ in
                MainActor.assumeIsolated {
                    self?.drop() // iOS started its sound anew: everything from before is dead
                    self?.again()
                }
            },
        ]
    }

    deinit { watchers.forEach(NotificationCenter.default.removeObserver) }

    /// Everything heard from now on goes to `request`, and the last second before it when it was watching.
    func hear(with request: SFSpeechAudioBufferRecognitionRequest) throws {
        try start()
        feed.send(to: request)
    }

    /// Calls once when somebody starts to talk.
    func watch(_ onSpeech: @escaping @MainActor () -> Void) throws {
        try start()
        feed.watch { Task { @MainActor in onSpeech() } }
    }

    /// Hands-free it stays on and hears nothing.
    func rest() {
        feed.send(to: nil)
        if !AudioSession.isHandsFree { stop() }
    }

    func stop() {
        isWanted = false
        retry?.cancel()
        feed.send(to: nil)
        drop()
    }

    private func drop() {
        guard let engine else { return }
        self.engine = nil
        engine.inputNode.removeTap(onBus: 0)
        engine.stop()
    }

    private func start() throws {
        if let engine, engine.isRunning { return }
        drop()
        isWanted = true
        do { try AudioSession.listen() } catch { throw Refusal("Another app is using the microphone.") }
        let engine = AVAudioEngine() // an old one keeps the format of the last microphone, and iOS ends the app over that
        let input = engine.inputNode
        let format = input.inputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else { throw Refusal("This device has no microphone.") }
        Self.tap(input, format, feed)
        engine.prepare()
        do { try engine.start() } catch { throw Refusal("The microphone didn’t start.") }
        self.engine = engine
    }

    /// Headphones came or went, or a call is over. What was being heard goes on.
    private func again() {
        guard isDeaf else { return }
        retry?.cancel()
        if revive() { return }
        retry = Task { [weak self] in
            for _ in 1..<Self.mostTries {
                try? await Task.sleep(for: Self.breath)
                guard !Task.isCancelled, let self, self.isDeaf else { return }
                if self.revive() { return }
            }
            if !Task.isCancelled { self?.onLost?() }
        }
    }

    /// Switches it on again after iOS took it away. What it was listening for goes on.
    func revive() -> Bool {
        guard isDeaf else { return true }
        drop()
        return (try? start()) != nil
    }

    /// Called by iOS on its own thread, so nothing here touches the class.
    private nonisolated static func tap(_ input: AVAudioInputNode, _ format: AVAudioFormat, _ feed: Feed) {
        input.removeTap(onBus: 0)
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in feed.take(buffer) }
    }
}
