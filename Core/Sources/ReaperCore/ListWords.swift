import Foundation

/// "Milch" ticks off "Milch" and "2 Liter Milch", but not "Milchreis".
public enum ListWords {
    public static func fits(_ title: String, _ asked: String) -> Bool {
        let (all, wanted) = (words(title), words(asked))
        return !wanted.isEmpty && wanted.allSatisfy(all.contains)
    }

    private static func words(_ text: String) -> [String] {
        text.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: nil).split { !$0.isLetter && !$0.isNumber }.map(String.init)
    }
}
