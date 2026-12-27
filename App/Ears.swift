import AVFoundation
import Speech
import ReaperCore

/// Hears one sentence with Apple's speech recognizer: on the phone itself where the language allows it.
@MainActor
final class Ears {
    private static let silenceAtStart: Duration = .seconds(8)

    let microphone = Microphone()
    private var needsServers: Set<String> = [] // languages this phone couldn't recognize on its own
    private var request: SFSpeechAudioBufferRecognitionRequest?
    private var task: SFSpeechRecognitionTask?
    private var waiting: CheckedContinuation<String, Error>?
    private var clock: Task<Void, Never>?
    private var heard = ""
    private var turn = 0 // callbacks of an earlier sentence may still arrive
    private var needsName = false // hands-free: only a sentence with "Reaper" or "Jarvis" in it counts

    /// The next sentence, or "" when nobody says anything.
    func listen(language: String) async throws -> String { try await hear(language, needsName: false) }

    /// Waits as long as it takes until somebody calls Reaper. The sentence from its name on.
    func waitForName(language: String) async throws -> String { try await hear(language, needsName: true) }

    private func hear(_ language: String, needsName: Bool) async throws -> String {
        finish(.success("")) // a newer listen replaces the one still waiting
        turn += 1
        let mine = turn
        try await Self.askPermission()
        guard mine == turn else { return "" } // stopped or replaced while you answered iOS
        guard let recognizer = SFSpeechRecognizer(locale: Locale(identifier: language)) else { throw Refusal("This iPhone can’t recognize that language.") }
        guard recognizer.isAvailable else { throw Refusal("Speech recognition isn’t available right now. Check your internet.") }
        self.needsName = needsName
        return try await withCheckedThrowingContinuation { continuation in
            waiting = continuation
            do { try needsName ? watch(recognizer) : start(recognizer) } catch { finish(.failure(error)) }
        }
    }

    func stop() {
        turn += 1
        finish(.success(""))
        if AudioSession.isHandsFree { return }
        microphone.stop()
        AudioSession.release()
    }

    /// The recognizer sleeps until somebody talks.
    private func watch(_ recognizer: SFSpeechRecognizer) throws {
        turn += 1
        let mine = turn
        close()
        try microphone.watch { [weak self] in
            guard let self, mine == self.turn, self.waiting != nil else { return }
            do { try self.start(recognizer) } catch { self.finish(.failure(error)) }
        }
    }

    private func start(_ recognizer: SFSpeechRecognizer) throws {
        turn += 1
        let mine = turn
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        request.addsPunctuation = true
        request.contextualStrings = ["Reaper", "Jarvis", "Hey Reaper", "Hey Jarvis", "Totenkopf-Modus", "Bau mir ein Business"]
        let onDevice = recognizer.supportsOnDeviceRecognition && !needsServers.contains(recognizer.locale.identifier)
        request.requiresOnDeviceRecognition = onDevice
        self.request = request
        heard = ""

        try microphone.hear(with: request)
        task = Self.recognize(recognizer, request) { [weak self] text, isFinal, code in
            guard let self, mine == self.turn, self.waiting != nil else { return }
            self.update(text: text, isFinal: isFinal, recognizer)
            if let code, mine == self.turn, self.waiting != nil { self.stopped(code: code, onDevice: onDevice, recognizer) }
        }
        wait(needsName ? WakeRules.patience : Self.silenceAtStart, recognizer)
    }

    private func update(text: String?, isFinal: Bool, _ recognizer: SFSpeechRecognizer) {
        if let text, !text.isEmpty, text != heard {
            heard = text
            // Somebody talks to somebody else: that needs no quick answer, only an end some time.
            if !needsName || WakeRules.called(text) != nil { wait(HearingRules.pause(after: text), recognizer) }
        }
        if isFinal { over(recognizer) }
    }

    /// The sentence is over. Hands-free and not meant for Reaper: forgotten at once.
    private func over(_ recognizer: SFSpeechRecognizer) {
        guard needsName else { return finish(.success(heard)) }
        if let sentence = WakeRules.called(heard) { return finish(.success(sentence)) }
        do { try watch(recognizer) } catch { finish(.failure(error)) }
    }

    private func stopped(code: Int, onDevice: Bool, _ recognizer: SFSpeechRecognizer) {
        switch HearingRules.after(code: code, heard: heard, onDevice: onDevice) {
        case .done: over(recognizer)
        case let .failed(reason): finish(.failure(Refusal(reason)))
        case .retryOnline:
            needsServers.insert(recognizer.locale.identifier)
            close()
            do { try start(recognizer) } catch { finish(.failure(error)) }
        }
    }

    /// The sentence is over once you have been quiet for this long.
    private func wait(_ quiet: Duration, _ recognizer: SFSpeechRecognizer) {
        let mine = turn
        clock?.cancel()
        clock = Task { [weak self] in
            try? await Task.sleep(for: quiet)
            guard !Task.isCancelled, let self, mine == self.turn else { return }
            self.over(recognizer)
        }
    }

    private func close() {
        clock?.cancel()
        clock = nil
        microphone.rest()
        guard request != nil else { return }
        request?.endAudio()
        task?.cancel()
        request = nil
        task = nil
    }

    private func finish(_ result: Result<String, Error>) {
        close()
        let answer = waiting
        waiting = nil
        answer?.resume(with: result)
    }

    // MARK: Called by iOS on its own threads, so nothing here touches the class

    private nonisolated static func recognize(_ recognizer: SFSpeechRecognizer, _ request: SFSpeechAudioBufferRecognitionRequest,
                                              onUpdate: @escaping @MainActor (String?, Bool, Int?) -> Void) -> SFSpeechRecognitionTask {
        recognizer.recognitionTask(with: request) { result, error in
            let text = result?.bestTranscription.formattedString
            let isFinal = result?.isFinal ?? false
            let code = (error as NSError?)?.code
            Task { @MainActor in onUpdate(text, isFinal, code) }
        }
    }

    private nonisolated static func askPermission() async throws {
        let speech = await withCheckedContinuation { c in SFSpeechRecognizer.requestAuthorization { c.resume(returning: $0) } }
        guard speech == .authorized else { throw Refusal("Allow speech recognition for Reaper in the Settings app.") }
        let microphone = await withCheckedContinuation { c in AVAudioSession.sharedInstance().requestRecordPermission { c.resume(returning: $0) } }
        guard microphone else { throw Refusal("Allow the microphone for Reaper in the Settings app.") }
    }
}
