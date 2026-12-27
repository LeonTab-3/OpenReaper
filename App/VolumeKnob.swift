import MediaPlayer
import UIKit

/// iOS has no call to set the volume. Its own volume slider does it, so Reaper keeps one out of sight.
@MainActor
final class VolumeKnob {
    private let view = MPVolumeView(frame: CGRect(x: -2000, y: -2000, width: 100, height: 40))

    /// `change` gets the volume now, from 0 to 1. Returns the new one, or nil when iOS shows no slider.
    func turn(_ change: (Float) -> Float) async -> Float? {
        if view.window == nil {
            let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            guard let window = scenes.flatMap(\.windows).first(where: \.isKeyWindow) else { return nil }
            window.addSubview(view)
        }
        try? await Task.sleep(for: .milliseconds(120)) // the slider follows the real volume a moment after it appears
        guard let slider = view.subviews.compactMap({ $0 as? UISlider }).first else { return nil }
        let level = min(max(change(slider.value), 0), 1)
        slider.value = level
        slider.sendActions(for: .valueChanged)
        return level
    }
}
