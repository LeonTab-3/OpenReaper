import CoreImage

/// The text of a QR code in one camera picture, "" when there is none.
enum QRReader {
    private static let largest = 4_000_000

    static func text(gray: Data, width: Int) throws -> String {
        guard width > 0, gray.count >= width, gray.count <= largest else { throw Refusal("Bad picture") }
        let height = gray.count / width
        guard let provider = CGDataProvider(data: gray.prefix(width * height) as CFData),
              let picture = CGImage(width: width, height: height, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: width,
                                    space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.none.rawValue),
                                    provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent) else { throw Refusal("Bad picture") }
        let detector = CIDetector(ofType: CIDetectorTypeQRCode, context: nil, options: [CIDetectorAccuracy: CIDetectorAccuracyHigh])
        let codes = detector?.features(in: CIImage(cgImage: picture)).compactMap { ($0 as? CIQRCodeFeature)?.messageString }
        return codes?.first ?? ""
    }
}
