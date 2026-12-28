import AppIntents

/// What Siri, the Action button or a shortcut may tell Reaper. The page picks it up once it is ready.
@MainActor
enum Calls {
    private static var waiting: (question: String, until: Date)?
    /// Tells the page that something waits, when there is a page already.
    static var onCall: (() -> Void)?

    /// `question`: "" just starts to listen.
    static func make(_ question: String, for seconds: TimeInterval = .infinity) {
        waiting = (question, seconds.isFinite ? Date().addingTimeInterval(seconds) : .distantFuture)
        onCall?()
    }

    static func take() -> String? {
        defer { waiting = nil }
        return waiting.flatMap { $0.until > Date() ? $0.question : nil }
    }
}

/// German: App/de.lproj/Localizable.strings and AppShortcuts.strings
struct TalkToReaper: AppIntent {
    static var title: LocalizedStringResource = "Talk to Reaper"
    static var description = IntentDescription("Opens Reaper, and it listens at once.")
    static var openAppWhenRun = true

    @MainActor
    func perform() async throws -> some IntentResult {
        Calls.make("")
        return .result()
    }
}

struct AskReaper: AppIntent {
    static var title: LocalizedStringResource = "Ask Reaper something"
    static var description = IntentDescription("Asks Reaper your question, and it answers aloud.")
    static var openAppWhenRun = true

    @Parameter(title: "Question", requestValueDialog: "What shall I ask Reaper?")
    var question: String

    @MainActor
    func perform() async throws -> some IntentResult {
        Calls.make(String(question.prefix(500)))
        return .result()
    }
}

struct ReaperShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: TalkToReaper(), phrases: ["Talk to \(.applicationName)", "Speak with \(.applicationName)", "Wake up \(.applicationName)"],
                    shortTitle: "Talk to Reaper", systemImageName: "waveform")
        AppShortcut(intent: AskReaper(), phrases: ["Ask \(.applicationName)"], shortTitle: "Ask Reaper", systemImageName: "questionmark.bubble")
    }
}
