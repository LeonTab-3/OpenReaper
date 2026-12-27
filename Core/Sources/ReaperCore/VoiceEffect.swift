import Foundation

/// Turns a plain voice into a calm machine: lower, with a quiet second voice an octave below and a touch of steel.
/// The consonants go past all of that at their own height: every word has to be easy to follow, for a whole day.
public enum VoiceEffect {
    /// Seconds the steel rings on after the last word.
    public static let tail = 0.35
    /// The loudest sample of every sentence, so all are equally loud.
    public static let peak: Float = 0.97

    private typealias Echo = (seconds: Double, level: Float)
    private static let bodyRatio = 0.84
    private static let deepRatio = 0.42
    private static let deepLevel: Float = 0.34
    private static let grain = 0.046 // seconds: long enough for the deepest voice
    private static let vowelsBelow = 2600.0
    private static let deepBelow = 1400.0
    private static let steel: [Echo] = [(0.0051, 0.72), (0.0067, -0.70), (0.0089, 0.68)]
    private static let steelLevel: Float = 0.2
    private static let steelHides: Float = 0.12 // how much of the voice the steel takes the place of
    private static let drive: Float = 1.5
    private static let edgeDrive: Float = 1.5
    private static let edgeLevel: Float = 1.1
    private static let room: [Echo] = [(0.0311, 0.70), (0.0389, 0.68), (0.0431, 0.66), (0.0477, 0.64)]
    private static let roomLevel: Float = 0.03
    private static let rumbleBelow = 170.0 // a phone's speaker can't play it, it would only take the loudness away
    private static let rumbleCut: Float = 0.75
    private static let biteAbove = 900.0
    private static let bite: Float = 1.3
    private static let push: Float = 1.0

    public static func reaper(_ voice: [Float], sampleRate: Double) -> [Float] {
        let clean = voice.map { $0.isFinite ? $0 : 0 }
        guard let loudest = clean.map(abs).max(), loudest > 0 else { return clean }
        let dry = clean.map { $0 / loudest } + [Float](repeating: 0, count: Int(sampleRate * tail))
        let body = lower(dry, by: bodyRatio, sampleRate: sampleRate)
        let vowels = below(vowelsBelow, body, sampleRate: sampleRate)
        let deep = below(deepBelow, lower(dry, by: deepRatio, sampleRate: sampleRate), sampleRate: sampleRate)
        let crisp = late(dry, by: grain / 2, sampleRate: sampleRate) // in step with the lowered voice, but at its own height
        let edges = zip(crisp, below(vowelsBelow, crisp, sampleRate: sampleRate)).map { tanh(($0 - $1) * edgeDrive) * edgeLevel }
        let running = zip(vowels, deep).map { $0 + $1 * deepLevel }
        let ringing = ring(steel, running, sampleRate: sampleRate) { 1 - abs($0) }
        let machine = running.indices.map { tanh(drive * (running[$0] * (1 - steelHides) + ringing[$0] * steelLevel)) + edges[$0] }
        let hall = ring(room, machine, sampleRate: sampleRate) { _ in 1 }
        let loud = forSmallSpeaker(zip(machine, hall).map { $0 + $1 * roomLevel }, sampleRate: sampleRate)
        return finish(loud, sampleRate: sampleRate)
    }

    private static func late(_ sound: [Float], by seconds: Double, sampleRate: Double) -> [Float] {
        let delay = min(sound.count, Int(seconds * sampleRate))
        return [Float](repeating: 0, count: delay) + sound.dropLast(delay)
    }

    /// The same words at a lower pitch and the same speed: two readers take turns, each fades out before it jumps ahead.
    private static func lower(_ sound: [Float], by ratio: Double, sampleRate: Double) -> [Float] {
        let window = grain * sampleRate
        return sound.indices.map { i in
            let first = (Double(i) * (1 - ratio) / window).truncatingRemainder(dividingBy: 1)
            let second = first < 0.5 ? first + 0.5 : first - 0.5
            let fade = Float(0.5 - 0.5 * cos(2 * .pi * first)) // the other reader has the rest
            return fade * read(sound, at: Double(i) - first * window) + (1 - fade) * read(sound, at: Double(i) - second * window)
        }
    }

    private static func read(_ sound: [Float], at position: Double) -> Float {
        guard position >= 0 else { return 0 }
        let i = Int(position)
        let next = i + 1 < sound.count ? sound[i + 1] : 0
        let part = Float(position - Double(i))
        return sound[i] * (1 - part) + next * part
    }

    /// Only what lies below a frequency.
    private static func below(_ frequency: Double, _ sound: [Float], sampleRate: Double) -> [Float] {
        let smooth = Float(1 - exp(-2 * .pi * frequency / sampleRate))
        var once: Float = 0, twice: Float = 0
        return sound.map { value in
            once += smooth * (value - once)
            twice += smooth * (once - twice)
            return twice
        }
    }

    /// Echoes so close together that they sound like a metal body, or like a hall when they are further apart.
    private static func ring(_ echoes: [Echo], _ sound: [Float], sampleRate: Double, loudness: (Float) -> Float) -> [Float] {
        var sum = [Float](repeating: 0, count: sound.count)
        for (seconds, level) in echoes {
            let delay = Int(seconds * sampleRate)
            let gain = loudness(level)
            var echo = sound
            for i in stride(from: delay, to: echo.count, by: 1) { echo[i] += level * echo[i - delay] }
            for i in sum.indices { sum[i] += gain * echo[i] }
        }
        return sum
    }

    /// Moves the force up to where a phone is loud.
    private static func forSmallSpeaker(_ sound: [Float], sampleRate: Double) -> [Float] {
        let rumble = below(rumbleBelow, sound, sampleRate: sampleRate)
        let dull = below(biteAbove, sound, sampleRate: sampleRate)
        return sound.indices.map { tanh(push * (sound[$0] - rumbleCut * rumble[$0] + bite * (sound[$0] - dull[$0]))) }
    }

    /// Fades the end and makes every sentence equally loud.
    private static func finish(_ sound: [Float], sampleRate: Double) -> [Float] {
        let fade = min(sound.count, Int(sampleRate * tail))
        let ended = sound.enumerated().map { i, value in
            let left = sound.count - 1 - i
            return left < fade ? value * Float(left) / Float(fade) : value
        }
        guard let loudest = ended.map(abs).max(), loudest > 0 else { return ended }
        return ended.map { $0 / loudest * peak }
    }
}
