#if canImport(llama)
import Foundation
import llama
import ReaperCore

/// The AI on the phone itself: no key, no internet. Runs a model file with llama.cpp.
/// Everything here may take long, so it is only used from the queue of `Mind`.
final class LocalMind {
    struct Question {
        let opening: ChatFormat.Opening
        let talk: [ChatFormat.Turn]
        let ask: String
        var picture: Data?
        var begun = "" // what it already said before it was cut off
        var longest = 400
    }

    enum Trouble: Error { case load, format, memory, picture, tooLong, stopped, broken }

    private static let room: Int32 = 4096 // words and word parts it can keep in mind at once
    private static let gulp = 256 // how many it reads at a time, so "stop" is heard soon
    private static let warmth: Float = 0.6

    /// The rules as the AI has them in mind. Another LocalMind can take them over instead of reading them again.
    struct Rules { var tokens: [llama_token] = []; var state: [UInt8] = [] }

    let usesGPU: Bool
    private(set) var rules: Rules
    let file: URL
    private let style: ChatFormat.Style
    private let model: OpaquePointer
    private let context: OpaquePointer
    private let words: OpaquePointer
    private let eyesFile: URL?
    private var read: [llama_token] = [] // what it has in mind now

    init(file: URL, eyes: URL?, usesGPU: Bool, threads: Int32, rules: Rules = Rules()) throws {
        Self.start
        self.usesGPU = usesGPU
        self.rules = rules
        eyesFile = eyes
        var m = llama_model_default_params()
        m.n_gpu_layers = usesGPU ? -1 : 0
        m.load_mode = LLAMA_LOAD_MODE_MMAP // iOS may drop pages of the file and read them again
        m.lazy_mode = LLAMA_LAZY_MODE_ON
        m.use_extra_bufts = false // no second copy of the model in memory
        guard let model = llama_model_load_from_file(file.path, m) else { throw Trouble.load }
        guard let template = llama_model_chat_template(model, nil), let style = ChatFormat.Style.of(template: String(cString: template)) else {
            llama_model_free(model)
            throw Trouble.format
        }
        var c = llama_context_default_params()
        c.n_ctx = UInt32(Self.room)
        c.n_batch = UInt32(Self.gulp)
        c.n_ubatch = UInt32(Self.gulp)
        c.n_threads = threads
        c.n_threads_batch = threads
        c.offload_kqv = usesGPU
        c.op_offload = usesGPU
        guard let context = llama_init_from_model(model, c) else {
            llama_model_free(model)
            throw Trouble.memory
        }
        self.file = file
        self.style = style
        self.model = model
        self.context = context
        words = llama_model_get_vocab(model)
    }

    deinit {
        llama_free(context)
        llama_model_free(model)
    }

    private static let start: Void = {
        llama_backend_init()
        llama_log_set({ _, _, _ in }, nil)
        mtmd_helper_log_set({ _, _, _ in }, nil)
    }()

    /// Reads the rules ahead, so the first answer doesn't wait for them.
    func prepare(_ opening: ChatFormat.Opening, isStopped: () -> Bool) throws {
        try recall(rules: tokens(ChatFormat.opening(opening, style), isStart: true), isStopped)
    }

    /// `onText` gets the answer as it grows.
    func answer(_ q: Question, isStopped: () -> Bool, onText: (String) -> Void) throws {
        let start = tokens(ChatFormat.opening(q.opening, style), isStart: true)
        if let picture = q.picture {
            try look(at: picture, q, start, isStopped)
        } else {
            try think(over: fitting(q, after: start.count), start, isStopped)
        }
        try talk(q, isStopped, onText)
    }

    // MARK: Reading

    private func tokens(_ pieces: [ChatFormat.Piece], isStart: Bool = false) -> [llama_token] {
        pieces.enumerated().flatMap { index, piece in tokens(piece.text, marks: piece.isMark, isStart: isStart && index == 0) }
    }

    private func tokens(_ text: String, marks: Bool, isStart: Bool) -> [llama_token] {
        let length = Int32(text.utf8.count)
        var out = [llama_token](repeating: 0, count: Int(length) + 8)
        let count = llama_tokenize(words, text, length, &out, Int32(out.count), isStart, marks)
        return count > 0 ? Array(out.prefix(Int(count))) : []
    }

    /// The talk so far and the question. When it gets too long the oldest lines go first, then the end of the question.
    private func fitting(_ q: Question, after used: Int) -> [llama_token] {
        let free = Int(Self.room) - used - q.longest - 8
        let ending = tokens(ChatFormat.answer(style, begun: q.begun))
        let ask = tokens(ChatFormat.turn(.init(isReaper: false, text: q.ask), style))
        guard ask.count + ending.count <= free else {
            let kept = String(q.ask.prefix(q.ask.count * max(0, free - 32) / max(1, ask.count + ending.count)))
            return tokens(ChatFormat.turn(.init(isReaper: false, text: kept), style)) + ending
        }
        var left = free - ask.count - ending.count
        var before: [[llama_token]] = []
        for turn in q.talk.reversed() {
            let line = tokens(ChatFormat.turn(turn, style))
            guard line.count <= left else { break }
            left -= line.count
            before.insert(line, at: 0)
        }
        return before.flatMap { $0 } + ask + ending
    }

    private func think(over rest: [llama_token], _ start: [llama_token], _ isStopped: () -> Bool) throws {
        let all = start + rest
        if read.count < all.count, !read.isEmpty, all.starts(with: read) { // the talk just goes on
            return try take(Array(all.dropFirst(read.count)), isStopped)
        }
        try recall(rules: start, isStopped)
        try take(rest, isStopped)
    }

    /// Has just the rules in mind afterwards: from the last time, or by reading them.
    private func recall(rules start: [llama_token], _ isStopped: () -> Bool) throws {
        forget()
        if rules.tokens == start, llama_state_seq_set_data(context, rules.state, rules.state.count, 0) > 0 {
            read = start
            return
        }
        forget()
        try take(start, isStopped)
        var state = [UInt8](repeating: 0, count: llama_state_seq_get_size(context, 0))
        let size = llama_state_seq_get_data(context, &state, state.count, 0)
        rules = size > 0 ? Rules(tokens: start, state: Array(state.prefix(size))) : Rules()
    }

    private func forget() {
        llama_memory_clear(llama_get_memory(context), true)
        read = []
    }

    private func take(_ tokens: [llama_token], _ isStopped: () -> Bool) throws {
        for from in stride(from: 0, to: tokens.count, by: Self.gulp) {
            if isStopped() { throw Trouble.stopped }
            var part = Array(tokens[from..<min(from + Self.gulp, tokens.count)])
            let result = part.withUnsafeMutableBufferPointer { llama_decode(context, llama_batch_get_one($0.baseAddress, Int32($0.count))) }
            guard result == 0 else {
                forget()
                throw result == 1 ? Trouble.tooLong : Trouble.broken
            }
            read += part
        }
    }

    // MARK: Talking

    private func talk(_ q: Question, _ isStopped: () -> Bool, _ onText: (String) -> Void) throws {
        guard let choice = llama_sampler_chain_init(llama_sampler_chain_default_params()) else { throw Trouble.memory }
        defer { llama_sampler_free(choice) }
        llama_sampler_chain_add(choice, llama_sampler_init_penalties(llama_vocab_n_tokens(words), 128, 1.08, 0, 0)) // small models like to repeat themselves
        llama_sampler_chain_add(choice, llama_sampler_init_top_k(40))
        llama_sampler_chain_add(choice, llama_sampler_init_top_p(0.9, 1))
        llama_sampler_chain_add(choice, llama_sampler_init_temp(Self.warmth))
        llama_sampler_chain_add(choice, llama_sampler_init_dist(UInt32.random(in: 0...UInt32.max)))

        var letters = WholeLetters()
        for _ in 0..<q.longest {
            if isStopped() { throw Trouble.stopped }
            let next = llama_sampler_sample(choice, context, -1)
            if llama_vocab_is_eog(words, next) { return }
            let text = letters.add(piece(next))
            if !text.isEmpty { onText(text) }
            try take([next], isStopped)
        }
    }

    private func piece(_ token: llama_token) -> [UInt8] {
        var out = [CChar](repeating: 0, count: 128)
        let count = llama_token_to_piece(words, token, &out, Int32(out.count), 0, false)
        return count > 0 ? out.prefix(Int(count)).map { UInt8(bitPattern: $0) } : []
    }

    // MARK: Seeing

    /// Only while it looks: they need a lot of memory.
    private func openEyes() -> OpaquePointer? {
        guard let eyesFile else { return nil }
        var p = mtmd_context_params_default()
        p.use_gpu = usesGPU
        p.print_timings = false
        p.warmup = false
        p.n_threads = llama_n_threads(context)
        p.image_max_tokens = 280
        return mtmd_init_from_file(eyesFile.path, model, p)
    }

    /// Reads the rules, the picture and the question. Earlier lines stay out: they rarely belong to what the camera shows.
    private func look(at picture: Data, _ q: Question, _ start: [llama_token], _ isStopped: () -> Bool) throws {
        guard let eyes = openEyes() else { throw Trouble.picture }
        defer { mtmd_free(eyes) }
        let seen = picture.withUnsafeBytes { bytes in
            mtmd_helper_bitmap_init_from_buf(eyes, bytes.bindMemory(to: UInt8.self).baseAddress, bytes.count, false, mtmd_helper_init_opt_default())
        }
        guard let bitmap = seen.bitmap else { throw Trouble.picture }
        defer { mtmd_bitmap_free(bitmap) }
        guard let chunks = mtmd_input_chunks_init() else { throw Trouble.memory }
        defer { mtmd_input_chunks_free(chunks) }

        try recall(rules: start, isStopped)
        let marker = String(cString: mtmd_default_marker())
        let ask = q.ask.replacingOccurrences(of: "<|", with: "").replacingOccurrences(of: "|>", with: "").replacingOccurrences(of: marker, with: "")
        let prompt = (ChatFormat.turn(.init(isReaper: false, text: marker + "\n" + ask), style) + ChatFormat.answer(style, begun: q.begun)).map(\.text).joined()
        let result = prompt.withCString { text -> Int32 in
            var input = mtmd_input_text()
            input.text = text
            input.text_len = strlen(text)
            input.add_special = false
            input.parse_special = true
            var pictures: [OpaquePointer?] = [bitmap]
            return mtmd_tokenize(eyes, chunks, &input, &pictures, 1)
        }
        guard result == 0 else { throw Trouble.picture }
        if isStopped() { throw Trouble.stopped }
        var end: llama_pos = 0
        guard mtmd_helper_eval_chunks(eyes, context, chunks, llama_pos(read.count), 0, Int32(Self.gulp), true, &end) == 0 else {
            forget()
            throw Trouble.broken
        }
        read = [LLAMA_TOKEN_NULL] // a picture isn't made of words: the next question starts from the rules
    }
}
#else
import Foundation
import ReaperCore

/// The library has no part for the simulator, so there Reaper's own AI only says so.
final class LocalMind {
    struct Question {
        let opening: ChatFormat.Opening
        let talk: [ChatFormat.Turn]
        let ask: String
        var picture: Data?
        var begun = ""
        var longest = 400
    }

    struct Rules {}
    enum Trouble: Error { case load, format, memory, picture, tooLong, stopped, broken }
    let usesGPU: Bool
    let file: URL
    let rules = Rules()

    init(file: URL, eyes: URL?, usesGPU: Bool, threads: Int32, rules: Rules = Rules()) throws { throw Trouble.load }
    func prepare(_ opening: ChatFormat.Opening, isStopped: () -> Bool) throws { throw Trouble.load }
    func answer(_ q: Question, isStopped: () -> Bool, onText: (String) -> Void) throws { throw Trouble.load }
}
#endif
