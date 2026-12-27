package com.openreaper.phone

/** A person in your contacts and their number. */
internal data class Person(val name: String, val number: String)

/** What PhoneWays decides without Android, so it can be tested. */
internal object WayRules {
    private val NUMBER = Regex("""\+?\d{3,15}""")

    fun digits(text: String): String = text.filter { it.isDigit() || it == '+' }

    fun isNumber(text: String): Boolean = NUMBER.matches(digits(text)) && text.none { it.isLetter() }

    /** The exact name first, then a first or last name, then a beginning. Several people come back as several, never a guess. */
    fun find(people: List<Person>, said: String): List<Person> {
        val want = said.trim().lowercase()
        if (want.isEmpty()) return emptyList()
        val same = people.filter { it.name.lowercase() == want }
        val part = people.filter { p -> p.name.lowercase().split(" ").any { it == want } }
        val start = people.filter { it.name.lowercase().startsWith(want) }
        return listOf(same, part, start).firstOrNull { it.isNotEmpty() }.orEmpty().distinctBy { it.name.lowercase() }
    }

    /** WhatsApp wants the country in front and nothing else: 0170 becomes 49170. */
    fun international(number: String): String {
        val d = digits(number)
        return when {
            d.startsWith("+") -> d.drop(1)
            d.startsWith("00") -> d.drop(2)
            d.startsWith("0") -> "49" + d.drop(1)
            else -> d
        }
    }

    /** "2026-12-28T10:00" in its parts, or null. */
    fun date(stamp: String): List<Int>? = Regex("""(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})""").matchEntire(stamp)?.groupValues?.drop(1)?.map { it.toInt() }

    fun page(text: String): String? = when {
        Regex("""https?://\S+""").matches(text) -> text
        Regex("""(?:[a-z0-9-]+\.)+[a-z]{2,}(?:/\S*)?""", RegexOption.IGNORE_CASE).matches(text) -> "https://$text"
        else -> null
    }
}
