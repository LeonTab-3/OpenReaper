package com.openreaper.phone

import org.junit.Assert.assertEquals
import org.junit.Test

class WayRulesTest {
    private val people = listOf(Person("Max Müller", "0170 1234567"), Person("Max Müller", "+49 30 123"), Person("Lisa", "0151"), Person("Lisa Berg", "0152"), Person("Tom Berg", "0160"))

    @Test fun findsPeopleAndNeverGuesses() {
        assertEquals(listOf("0170 1234567"), WayRules.find(people, "max").map { it.number }) // two numbers, one person
        assertEquals(listOf("Lisa"), WayRules.find(people, "Lisa").map { it.name }) // the exact name wins
        assertEquals(2, WayRules.find(people, "Berg").size)
        assertEquals(0, WayRules.find(people, "Paul").size)
    }

    @Test fun numbersForWhatsApp() {
        assertEquals("491701234567", WayRules.international("0170 1234567"))
        assertEquals("4930123", WayRules.international("+49 30 123"))
        assertEquals("4366012", WayRules.international("0043 66012"))
        assertEquals("", WayRules.international(""))
        assertEquals(listOf(true, false), listOf("0170 / 12 34", "Max 2").map(WayRules::isNumber))
    }

    @Test fun datesAndPages() {
        assertEquals(listOf(2026, 12, 28, 10, 0), WayRules.date("2026-12-28T10:00"))
        assertEquals(null, WayRules.date("morgen"))
        assertEquals("https://google.de", WayRules.page("google.de"))
        assertEquals(null, WayRules.page("rote schuhe"))
    }

    @Test fun looksUpOnlyKnownPages() {
        assertEquals("https://api.openligadb.de/getbltable/bl1/2026", LookupRules.url("table", "bl1/2026", "DE"))
        assertEquals(null, LookupRules.url("table", "../x", "DE"))
        assertEquals("https://html.duckduckgo.com/html/?q=rote%20schuhe%26x", LookupRules.url("web", "rote schuhe&x", "DE"))
        assertEquals(null, LookupRules.url("evil", "x", "DE"))
    }

    @Test fun saysTimesInGerman() {
        assertEquals("7:05 Uhr", CommandPlugin.clock(7, 5))
        assertEquals("1 Stunde 5 Minuten", CommandPlugin.span(3900))
    }
}
