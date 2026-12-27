package com.openreaper.phone

import java.net.URLEncoder

/** The pages the phone looks things up on. A web page can't send Reaper anywhere else. Same rules as the iPhone app (NetworkRules.swift). */
internal object LookupRules {
    private const val LONGEST = 200

    fun url(kind: String, query: String, country: String): String? {
        val words = URLEncoder.encode(query.take(LONGEST), "UTF-8").replace("+", "%20")
        val edition = if (country in setOf("DE", "AT", "CH")) "hl=de&gl=$country&ceid=$country:de" else "hl=en-US&gl=US&ceid=US:en"
        return when (kind) {
            "web" -> "https://html.duckduckgo.com/html/?q=$words"
            "news" -> if (query.isBlank()) "https://news.google.com/rss?$edition" else "https://news.google.com/rss/search?q=$words&$edition"
            "matches" -> if (query.isBlank()) null else "https://api.openligadb.de/getmatchesbyteam/$words/3/6"
            "table" -> if (Regex("bl[123]/20\\d{2}").matches(query)) "https://api.openligadb.de/getbltable/$query" else null
            "rate" -> if (Regex("[A-Z]{3}/[A-Z]{3}").matches(query)) "https://api.frankfurter.dev/v1/latest?base=${query.take(3)}&symbols=${query.takeLast(3)}" else null
            "coin" -> if (Regex("[a-z]{3,20}").matches(query)) "https://api.coingecko.com/api/v3/simple/price?ids=$query&vs_currencies=eur&include_24hr_change=true" else null
            else -> null
        }
    }
}
