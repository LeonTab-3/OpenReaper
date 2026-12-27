import SwiftUI
import UIKit

@main
struct ReaperApp: App {
    @UIApplicationDelegateAdaptor(Doorman.self) private var doorman

    var body: some Scene {
        WindowGroup {
            WebHost()
                .ignoresSafeArea() // the page draws under the notch itself
                .preferredColorScheme(.dark)
                .onOpenURL { Shortcuts.open($0) }
        }
    }
}

/// iOS starts Reaper for a moment when a part of its AI has arrived.
final class Doorman: NSObject, UIApplicationDelegate {
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
        MindFiles.shared.wake()
        return true
    }

    func application(_ application: UIApplication, handleEventsForBackgroundURLSession identifier: String, completionHandler: @escaping () -> Void) {
        MindFiles.shared.onSettled = completionHandler
        MindFiles.shared.wake()
    }
}

struct WebHost: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> WebHostController { WebHostController() }
    func updateUIViewController(_ controller: WebHostController, context: Context) {}
}
