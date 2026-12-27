import AVFoundation

/// The phone's one audio session, shared by Reaper's ears, its voice and the music commands.
@MainActor
enum AudioSession {
    private static var session: AVAudioSession { .sharedInstance() }
    private static var keepOthersPaused = false // you said "pause"
    /// Reaper keeps listening, also behind another app. The session then stays open the whole time.
    static var isHandsFree = false
    private static var isTalking = false // your music stays quiet, also when the microphone starts anew meanwhile
    private static let bothWays: AVAudioSession.CategoryOptions = [.defaultToSpeaker, .allowBluetoothA2DP]

    static func listen() throws {
        // Your music goes on while Reaper only waits for its name.
        try session.setCategory(.playAndRecord, mode: .default, options: bothWays.union(isHandsFree && !isTalking ? .mixWithOthers : .duckOthers))
        try session.setActive(true)
        Radio.shared.fade(isHandsFree && !isTalking ? .waiting : .talking)
    }

    /// Your music gets quieter while Reaper talks, and goes on.
    static func speak() throws {
        isTalking = true
        Radio.shared.fade(.talking)
        if isHandsFree {
            try session.setCategory(.playAndRecord, mode: .default, options: bothWays.union(.duckOthers))
        } else {
            try session.setCategory(.playback, mode: .default, options: [.duckOthers])
        }
        try session.setActive(true)
    }

    /// Lets your music be loud again.
    static func release() {
        isTalking = false
        if isHandsFree { return (try? listen()) ?? () }
        if Radio.shared.isOn { // Reaper's own radio needs the speaker for itself
            try? session.setCategory(.playback, mode: .default, options: [])
            try? session.setActive(true)
            return Radio.shared.fade(.nobody)
        }
        if session.isOtherAudioPlaying { keepOthersPaused = false } // you started it again yourself
        // The notice makes a paused app play on. Fails while a sound still ends: harmless.
        try? session.setActive(false, options: keepOthersPaused ? [] : .notifyOthersOnDeactivation)
    }

    static var isMusicPlaying: Bool { session.isOtherAudioPlaying }

    /// Taking the speaker for itself makes any other app pause, whichever one plays.
    static func pauseOthers() throws {
        try session.setCategory(isHandsFree ? .playAndRecord : .playback, mode: .default, options: isHandsFree ? bothWays : [])
        try session.setActive(true)
        keepOthersPaused = true
        release()
    }

    static func letOthersPlay() { keepOthersPaused = false }
}
