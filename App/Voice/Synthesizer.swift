import Foundation

/// Makes speech inside the phone with an open German voice (NOTICE says whose). One sentence at a time.
actor Synthesizer {
    static let sampleRate = 22_050.0
    private static let threads: Int32 = 2
    private static let speeds = 0.5...2.0

    private let folder: URL
    private var voice: OpaquePointer?
    private var failed = false

    init(folder: URL) { self.folder = folder }

    deinit { if let voice { SherpaOnnxDestroyOfflineTts(voice) } }

    /// Samples from -1 to 1, or nil when the voice can't be used.
    func samples(_ text: String, speed: Double) -> [Float]? {
        guard !text.isEmpty, let voice = loaded() else { return nil }
        let pace = speed.isFinite ? min(max(speed, Self.speeds.lowerBound), Self.speeds.upperBound) : 1
        var how = SherpaOnnxGenerationConfig()
        how.speed = Float(pace)
        how.silence_scale = 0.2
        guard let made = SherpaOnnxOfflineTtsGenerateWithConfig(voice, text, &how, nil, nil) else { return nil }
        defer { SherpaOnnxDestroyOfflineTtsGeneratedAudio(made) }
        guard made.pointee.n > 0, let first = made.pointee.samples else { return nil }
        return Array(UnsafeBufferPointer(start: first, count: Int(made.pointee.n)))
    }

    private func loaded() -> OpaquePointer? {
        if voice == nil, !failed {
            voice = load()
            failed = voice == nil
        }
        return voice
    }

    private func load() -> OpaquePointer? {
        let files = ["ultron-de.onnx", "tokens.txt", "espeak-ng-data"].map { folder.appendingPathComponent($0).path }
        guard files.allSatisfy(FileManager.default.fileExists(atPath:)) else { return nil }
        let text = files.map { strdup($0) } + [strdup("cpu")]
        defer { text.forEach { free($0) } }
        var setup = SherpaOnnxOfflineTtsConfig()
        setup.model.vits.model = UnsafePointer(text[0])
        setup.model.vits.tokens = UnsafePointer(text[1])
        setup.model.vits.data_dir = UnsafePointer(text[2])
        setup.model.vits.noise_scale = 0.5 // some melody, or it gets on your nerves
        setup.model.vits.noise_scale_w = 0.65
        setup.model.vits.length_scale = 1
        setup.model.num_threads = Self.threads
        setup.model.provider = UnsafePointer(text[3])
        setup.max_num_sentences = 1
        return SherpaOnnxCreateOfflineTts(&setup)
    }
}
