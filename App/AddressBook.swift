import Contacts
import ReaperCore

/// Your contacts, only looked at when you say a name. Nothing of them leaves the phone or goes to an AI.
enum AddressBook {
    enum Answer {
        case one(name: String, number: String, isSure: Bool)
        case several([String])
        case nobody
        case notAllowed
    }

    private static let namesKey = "people.names"
    private static var keys: [CNKeyDescriptor] { [CNContactGivenNameKey, CNContactFamilyNameKey, CNContactNicknameKey, CNContactOrganizationNameKey,
                               CNContactPhoneNumbersKey, CNContactBirthdayKey, CNContactPostalAddressesKey] as [CNKeyDescriptor] }

    static func find(_ name: String, landline: Bool = false) async -> Answer {
        // "Schreib 0171 2345678 Hallo": a number needs no contact.
        if name.range(of: #"^\+?\d[\d /()-]{5,20}$"#, options: .regularExpression) != nil { return .one(name: name, number: name, isSure: true) }
        guard let people = await everybody() else { return .notAllowed }
        switch People.find(meant(name), among: people.map(\.person), landline: landline) {
        case .one(let name, let number, let isSure): return .one(name: name, number: number, isSure: isSure)
        case .several(let names): return .several(names)
        case .nobody: return .nobody
        }
    }

    /// Whose birthday it is and when, nil without one.
    static func birthday(of name: String) async -> (name: String, day: DateComponents)? {
        let known = await everybody()?.filter { $0.birthday != nil } ?? []
        let (found, _) = People.match(meant(name), among: known.map(\.person))
        guard let person = found.first, found.allSatisfy({ $0.name == person.name }) else { return nil }
        return known.first { $0.person.name == person.name }?.birthday.map { (person.name, $0) }
    }

    /// Who has a birthday within so many days. Nil when you don't share your contacts.
    static func birthdays(within days: Int) async -> [Birthdays.Next]? {
        guard let people = await everybody() else { return nil }
        let known = people.compactMap { one in one.birthday.map { (name: one.person.name, day: $0) } }
        return Birthdays.next(known, from: Date(), within: days, calendar: .current)
    }

    /// Where somebody lives, when it is in your contacts and only one person fits.
    static func home(of name: String) async -> String? {
        let known = await everybody()?.filter { $0.home != nil } ?? []
        let (found, _) = People.match(meant(name), among: known.map(\.person))
        guard let person = found.first, found.allSatisfy({ $0.name == person.name }) else { return nil }
        return known.first { $0.person.name == person.name }?.home
    }

    static func add(_ name: String, number: String) async -> Bool {
        guard await isAllowed() else { return false }
        let words = name.split(separator: " ")
        let new = CNMutableContact()
        new.givenName = words.dropLast(words.count > 1 ? 1 : 0).joined(separator: " ")
        new.familyName = words.count > 1 ? String(words[words.count - 1]) : ""
        new.phoneNumbers = [CNLabeledValue(label: CNLabelPhoneNumberMobile, value: CNPhoneNumber(stringValue: number))]
        let request = CNSaveRequest()
        request.add(new, toContainerWithIdentifier: nil)
        return (try? CNContactStore().execute(request)) != nil
    }

    /// iOS 18 lets you share only some of your contacts. Then the others are missing here.
    static var isPartial: Bool {
        if #available(iOS 18.0, *) { return CNContactStore.authorizationStatus(for: .contacts) == .limited }
        return false
    }

    // MARK: What you call them
    /// "Mama" → "Sabine Müller", from now on.
    static func remember(_ called: String, as name: String) {
        let names = UserDefaults.standard.dictionary(forKey: namesKey) as? [String: String] ?? [:]
        UserDefaults.standard.set(names.merging([People.nickname(called): name]) { $1 }, forKey: namesKey)
    }

    private static func meant(_ called: String) -> String {
        let names = UserDefaults.standard.dictionary(forKey: namesKey) as? [String: String] ?? [:]
        return names[People.nickname(called)] ?? names[called.lowercased()] ?? called
    }

    // MARK: Reading
    private struct Entry: Sendable {
        let person: Person
        let birthday: DateComponents?
        let home: String?
    }

    private static func isAllowed() async -> Bool { (try? await CNContactStore().requestAccess(for: .contacts)) == true }

    private static func everybody() async -> [Entry]? {
        guard await isAllowed() else { return nil }
        return await Task.detached(priority: .userInitiated) {
            var all: [Entry] = []
            try? CNContactStore().enumerateContacts(with: CNContactFetchRequest(keysToFetch: keys)) { contact, _ in all.append(entry(contact)) }
            return all
        }.value
    }

    private static func address(_ contact: CNContact) -> String? {
        let all = contact.postalAddresses
        guard let at = (all.first { $0.label == CNLabelHome } ?? all.first)?.value else { return nil }
        let whole = [at.street, [at.postalCode, at.city].filter { !$0.isEmpty }.joined(separator: " ")].filter { !$0.isEmpty }.joined(separator: ", ")
        return whole.isEmpty ? nil : whole
    }

    private static func entry(_ contact: CNContact) -> Entry {
        let full = [contact.givenName, contact.familyName].filter { !$0.isEmpty }.joined(separator: " ")
        let others = [contact.givenName, contact.familyName, contact.nickname, contact.organizationName].filter { !$0.isEmpty }
        let mobile = [CNLabelPhoneNumberMobile, CNLabelPhoneNumberiPhone]
        let numbers = contact.phoneNumbers.map { Person.Number($0.value.stringValue, isMobile: mobile.contains($0.label ?? "")) }
        return Entry(person: Person(name: full.isEmpty ? others.first ?? "" : full, others: others, numbers: numbers), birthday: contact.birthday, home: address(contact))
    }
}
