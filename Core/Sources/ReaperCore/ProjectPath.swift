import Foundation

/// Names of folders and files the page asks for. It may only write inside its project, and only files like these.
public enum ProjectPath {
    public static let texts: Set<String> = ["html", "css", "js", "json", "txt", "md", "svg", "xml", "csv", "py", "ts", "sh", "java", "c", "h", "cpp", "cs", "swift", "kt", "php", "sql", "yml", "rb", "go", "rs", "lua"]
    public static let pictures: Set<String> = ["png", "jpg", "jpeg", "gif", "webp"]
    private static let deepest = 4

    /// "Meine / Seite!" → "Meine Seite". Nil when nothing is left.
    public static func project(_ asked: String) -> String? {
        let kept = asked.precomposedStringWithCanonicalMapping.unicodeScalars.map { isFine($0) || $0 == " " ? Character($0) : " " }
        let name = String(String(kept).split(separator: " ").joined(separator: " ").prefix(40)).trimmingCharacters(in: .whitespaces)
        return name.isEmpty ? nil : name
    }

    /// The path when it stays inside the project and has a known ending, else nil.
    public static func file(_ asked: String) -> String? {
        let path = asked.precomposedStringWithCanonicalMapping
        let parts = path.split(separator: "/", omittingEmptySubsequences: false)
        guard (1...deepest).contains(parts.count), parts.allSatisfy(isPart), let ending = ending(of: path) else { return nil }
        return texts.contains(ending) || pictures.contains(ending) ? path : nil
    }

    public static func isPicture(_ path: String) -> Bool { ending(of: path).map(pictures.contains) ?? false }

    private static func ending(of path: String) -> String? {
        guard let dot = path.lastIndex(of: "."), path[dot...].count > 1 else { return nil }
        return path[path.index(after: dot)...].lowercased()
    }

    private static func isPart(_ part: Substring) -> Bool {
        guard (1...60).contains(part.count), part.first != ".", part.first != " ", part.last != " " else { return false }
        return part.unicodeScalars.allSatisfy { isFine($0) || $0 == "." || $0 == " " }
    }

    private static func isFine(_ c: Unicode.Scalar) -> Bool { CharacterSet.alphanumerics.contains(c) || c == "-" || c == "_" }
}
