import AVFoundation
import ReaperCore

/// Speaks: German with Reaper's own voice, everything else with the iPhone's.
@MainActor
final class Mouth: NSObject, AVSpeechSynthesizerDelegate {
    private static let pause: Duration = .seconds(1) // between two sentences your music stays quiet

    private let reaper = ReaperVoice()
    private let synthesizer = AVSpeechSynthesizer()
    private var speaking: [ObjectIdentifier: (utterance: AVSpeechUtterance, done: CheckedContinuation<Void, Never>)] = [:]
    private var reaperTalks = 0
    private var release: Task<Void, Never>?

    override init() {
        super.init()
        synthesizer.delegate = self
        reaper.warm()
    }

    /// The next sentence, made while this one is still heard.
    func prepare(_ text: String, language: String, male: Bool, speed: Double) {
        if VoiceScript.speaks(language: language, male: male) { reaper.prepare(text, speed: speed) }
    }

    /// Returns when the sentence is over, or cut off.
    func speak(_ text: String, language: String, male: Bool, speed: Double) async {
        guard !text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty else { return }
        release?.cancel()
        try? AudioSession.speak() // without it Reaper still speaks, over the music
        if VoiceScript.speaks(language: language, male: male) {
            reaperTalks += 1
            let spoke = await reaper.speak(text, speed: speed)
            reaperTalks -= 1
            if spoke { return quiet() }
        }
        let utterance = AVSpeechUtterance(string: text)
        let chosen = Self.voice(language: language, male: male)
        utterance.voice = chosen ?? AVSpeechSynthesisVoice(language: language)
        utterance.pitchMultiplier = chosen != nil ? 1 : male ? 0.8 : 1.15
        utterance.rate = VoiceRules.rate(speed)
        await withCheckedContinuation { done in
            speaking[ObjectIdentifier(utterance)] = (utterance, done)
            synthesizer.speak(utterance)
        }
    }

    /// Before the microphone or your music gets the speaker.
    func rest() { reaper.rest() }

    func stop() {
        reaper.stop()
        synthesizer.stopSpeaking(at: .immediate)
        let waiting = speaking.values
        speaking = [:]
        waiting.forEach { $0.done.resume() }
    }

    private func finished(_ id: ObjectIdentifier) {
        speaking.removeValue(forKey: id)?.done.resume()
        quiet()
    }

    /// Lets your music be loud again, unless more is about to be said.
    private func quiet() {
        guard speaking.isEmpty, reaperTalks == 0 else { return }
        release?.cancel()
        release = Task { [weak self] in
            try? await Task.sleep(for: Self.pause)
            guard !Task.isCancelled, let self, self.speaking.isEmpty, self.reaperTalks == 0, AudioSession.isHandsFree || AVAudioSession.sharedInstance().category == .playback else { return }
            self.rest()
            AudioSession.release()
        }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didFinish utterance: AVSpeechUtterance) {
        let id = ObjectIdentifier(utterance)
        Task { @MainActor in self.finished(id) }
    }

    nonisolated func speechSynthesizer(_ synthesizer: AVSpeechSynthesizer, didCancel utterance: AVSpeechUtterance) {
        let id = ObjectIdentifier(utterance)
        Task { @MainActor in self.finished(id) }
    }

    private static func voice(language: String, male: Bool) -> AVSpeechSynthesisVoice? {
        let all = AVSpeechSynthesisVoice.speechVoices().map {
            VoiceInfo(id: $0.identifier, language: $0.language, gender: $0.gender == .male ? .male : $0.gender == .female ? .female : .unknown, quality: $0.quality.rawValue)
        }
        return VoiceRules.pick(all, language: language, male: male).flatMap { AVSpeechSynthesisVoice(identifier: $0.id) }
    }
}
