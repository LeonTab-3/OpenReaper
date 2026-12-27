// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "ReaperCore",
    platforms: [.iOS(.v16), .macOS(.v13)],
    products: [.library(name: "ReaperCore", targets: ["ReaperCore"])],
    targets: [
        .target(name: "ReaperCore"),
        .testTarget(name: "ReaperCoreTests", dependencies: ["ReaperCore"]),
    ]
)
