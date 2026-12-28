import ReaperCore
import UIKit

/// Answers in the page's place while iOS keeps the page asleep behind another app: with all the page understands
/// (SleepMind.swift), and by itself when that fails. What needs the page waits for a tap. Never silence.
@MainActor
final class StandIn {
    private static let patience: Duration = .milliseconds(3500)
    /// The whole mind says its own word after 3.5 seconds when an AI is slow. This one is for all else.
    private static let wholePatience: Duration = .seconds(6)
    private static let longest = 160 // tokens: behind another app it thinks slowly
    private static let mostTurns = 4
    private static let keeps: TimeInterval = 600 // a question nobody tapped is forgotten after that
    private let whole: SleepMind
    private let mind: Mind
    private let commands: InstantCommands
    private let say: @MainActor (String) async -> Void
    private var talk: [ChatFormat.Turn] = []
    /// What happened meanwhile, for the page's chat.
    private var missed: [[String: String]] = []
    private(set) var isAnswering = false

    init(whole: SleepMind, mind: Mind, commands: InstantCommands, say: @escaping @MainActor (String) async -> Void) {
        (self.whole, self.mind, self.commands, self.say) = (whole, mind, commands, say)
    }

    func takeMissed() -> [[String: String]] {
        defer { missed = [] }
        return missed
    }

    /// True when it ended with a question: then your answer needs no name.
    func answer(_ heard: String, _ p: Phrases) async -> Bool {
        isAnswering = true
        defer { isAnswering = false }
        let said = if let known = await askWhole(heard, p) { known } else { await answerAlone(heard, p) }
        missed.append(["asked": heard, "said": said])
        talk = (talk + [.init(isReaper: false, text: heard), .init(isReaper: true, text: said)]).suffix(Self.mostTurns)
        return SleepRules.asks(said)
    }

    /// With everything the page understands. Nil when that isn't there, and nothing was heard yet.
    private func askWhole(_ heard: String, _ p: Phrases) async -> String? {
        let (lines, out) = AsyncStream.makeStream(of: String.self)
        let speaker = Task { [say] in for await line in lines { await say(line) } }
        let hurry = bridgeSilence(out, p, after: Self.wholePatience)
        var spoken: [String] = []
        let reply = await whole.hear(heard) { line in
            hurry.cancel()
            spoken.append(line)
            out.yield(line)
        }
        hurry.cancel()
        out.finish()
        await speaker.value
        guard let reply else { return spoken.isEmpty ? nil : spoken.joined(separator: " ") }
        if reply.front == true { return await handOver(heard, p) }
        let said = reply.said ?? spoken.joined(separator: " ")
        return said.isEmpty ? nil : said
    }

    /// A word when the answer takes long, so nobody waits in silence.
    private func bridgeSilence(_ out: AsyncStream<String>.Continuation, _ p: Phrases, after patience: Duration) -> Task<Void, any Error> {
        Task {
            try await Task.sleep(for: patience)
            out.yield(p.say("One moment, Boss.", "Moment, Boss."))
        }
    }

    /// The everyday orders at once, questions with its own AI.
    private func answerAlone(_ heard: String, _ p: Phrases) async -> String {
        guard let meaning = Asleep.meaning(of: heard), let done = await carryOut(meaning, p) else { return await think(heard, p) }
        await say(done)
        return done
    }

    private func carryOut(_ meaning: Asleep.Meaning, _ p: Phrases) async -> String? {
        let now = Calendar.current.dateComponents([.hour, .minute], from: Date())
        switch meaning {
        case .hello: return p.say("Yes, Boss?", "Ja, Boss?")
        case .time: return p.say("It is ", "Es ist ") + p.clock(now.hour ?? 0, now.minute ?? 0) + "."
        case .date: return p.say("Today is ", "Heute ist ") + Date().formatted(Date.FormatStyle(locale: Locale(identifier: p.say("en_US", "de_DE"))).weekday(.wide).day().month(.wide)) + "."
        case .order(let o):
            return await commands.run(.init(action: o.action, text: o.text, number: o.number, hour: o.hour, minute: o.minute, lang: p.say("en", "de"), kind: o.kind))
        }
    }

    /// With its own AI, spoken sentence by sentence. Gives what was said.
    private func think(_ heard: String, _ p: Phrases) async -> String {
        guard mind.canAnswerAlone else { return await handOver(heard, p) }
        let (lines, out) = AsyncStream.makeStream(of: String.self)
        let speaker = Task { [say] in for await line in lines { await say(line) } }
        let hurry = bridgeSilence(out, p, after: Self.patience)
        var feed = SentenceFeed()
        try? await mind.answerAlone(heard, talk: talk, longest: Self.longest) { text in
            for sentence in feed.add(text) {
                hurry.cancel()
                out.yield(sentence)
            }
        }
        hurry.cancel()
        if let last = feed.end() { out.yield(last) }
        out.finish()
        await speaker.value
        guard let order = Asleep.order(in: feed.whole) else { return feed.whole.isEmpty ? await handOver(heard, p) : feed.whole }
        guard let meaning = Asleep.meaning(of: order), let done = await carryOut(meaning, p) else { return await handOver(heard, p) }
        await say(done)
        return done
    }

    /// The page does it as soon as you tap.
    private func handOver(_ heard: String, _ p: Phrases) async -> String {
        Calls.make(heard, for: Self.keeps)
        HandsFree.note("asleep", body: p.say("You said: \(heard). Tap here and I do it.", "Du hast gesagt: \(heard). Tipp hier, dann mache ich es."))
        let said = p.say("For that I need the front. Tap my message.", "Dafür muss ich nach vorne. Tipp auf meine Nachricht.")
        await say(said)
        return said
    }
}
