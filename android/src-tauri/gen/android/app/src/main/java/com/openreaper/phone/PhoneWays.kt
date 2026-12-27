package com.openreaper.phone

import android.Manifest
import android.app.Activity
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.provider.CalendarContract
import android.provider.ContactsContract.CommonDataKinds.Phone
import java.util.Calendar

/** Calls, messages, ways, appointments and the clipboard. Android opens the right app with everything filled in: the last tap is yours. */
internal class PhoneWays(private val activity: Activity) {
    fun act(a: CommandArgs): String? = when (a.action) {
        "call" -> call(a)
        "message" -> message(a)
        "route" -> if (a.text.isBlank()) null else { view("geo:0,0?q=${Uri.encode(a.text.take(LONGEST))}"); "Hier ist der Weg nach ${a.text}." }
        "web" -> if (a.text.isBlank()) null else {
            view(WayRules.page(a.text) ?: "https://www.google.com/search?q=${Uri.encode(a.text.take(LONGEST))}")
            "Ist im Browser offen."
        }
        "event" -> event(a)
        "copy" -> if (a.text.isBlank()) null else { clipboard.setPrimaryClip(ClipData.newPlainText("Reaper", a.text)); "Kopiert." }
        "clipboard" -> clipboard.primaryClip?.takeIf { it.itemCount > 0 }?.getItemAt(0)?.coerceToText(activity)?.toString()?.take(LONGEST)?.ifBlank { null }
            ?.let { "In deiner Zwischenablage steht: $it" } ?: "Deine Zwischenablage ist leer."
        else -> null
    }

    private val clipboard get() = activity.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager

    private fun go(intent: Intent) = activity.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    private fun view(address: String) = go(Intent(Intent.ACTION_VIEW, Uri.parse(address)))

    private fun call(a: CommandArgs): String {
        val who = a.who.ifBlank { a.text }
        return reach(who) { p ->
            when (a.kind) {
                "whatsapp", "chat" -> { view("https://wa.me/${WayRules.international(p.number)}"); "Hier ist der Chat mit ${p.name}. Tipp oben auf den Hörer." }
                else -> { go(Intent(Intent.ACTION_DIAL, Uri.fromParts("tel", WayRules.digits(p.number), null))); "${p.name} ist gewählt. Tipp auf Anrufen." }
            }
        }
    }

    private fun message(a: CommandArgs): String? {
        if (a.text.isBlank()) return null
        if (a.kind == "mail") {
            go(Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:")).putExtra(Intent.EXTRA_TEXT, a.text))
            return "Deine Mail ist fertig. Schau drüber und schick sie ab."
        }
        if (a.kind !in setOf("whatsapp", "sms")) return null
        if (a.who.isBlank()) { write(a.kind, "", a.text); return "Deine Nachricht ist fertig. Wähl aus, an wen, und tipp auf Senden." }
        return reach(a.who) { p -> write(a.kind, p.number, a.text); "Die Nachricht an ${p.name} ist fertig. Tipp auf Senden." }
    }

    private fun write(kind: String, number: String, text: String) =
        if (kind == "sms") go(Intent(Intent.ACTION_SENDTO, Uri.parse("smsto:${WayRules.digits(number)}")).putExtra("sms_body", text))
        else view("https://wa.me/${WayRules.international(number)}?text=${Uri.encode(text)}")

    private fun event(a: CommandArgs): String? {
        val (year, month, day, hour, minute) = WayRules.date(a.date) ?: return null
        if (a.text.isBlank()) return null
        val start = Calendar.getInstance().apply { set(year, month - 1, day, hour, minute, 0) }.timeInMillis
        go(Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI).putExtra(CalendarContract.Events.TITLE, a.text)
            .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, start).putExtra(CalendarContract.EXTRA_EVENT_END_TIME, start + HOUR_MS))
        return "Der Termin ist ausgefüllt. Tipp auf Speichern."
    }

    /** Finds the person, or says what is missing. */
    private fun reach(who: String, then: (Person) -> String): String {
        if (WayRules.isNumber(who)) return then(Person(who, who))
        if (activity.checkSelfPermission(Manifest.permission.READ_CONTACTS) != PackageManager.PERMISSION_GRANTED) {
            activity.requestPermissions(arrayOf(Manifest.permission.READ_CONTACTS), ASK_CONTACTS)
            return "Erlaub mir deine Kontakte und sag es nochmal."
        }
        val found = WayRules.find(people(), who)
        return when (found.size) {
            0 -> "$who finde ich nicht in deinen Kontakten."
            1 -> then(found[0])
            else -> "Da gibt es mehrere: ${found.take(MOST_NAMES).joinToString(", ") { it.name }}. Sag den ganzen Namen."
        }
    }

    private fun people(): List<Person> {
        val out = mutableListOf<Person>()
        activity.contentResolver.query(Phone.CONTENT_URI, arrayOf(Phone.DISPLAY_NAME, Phone.NUMBER), null, null, "${Phone.IS_SUPER_PRIMARY} DESC")?.use { c ->
            while (c.moveToNext()) out.add(Person(c.getString(0) ?: continue, c.getString(1) ?: continue))
        }
        return out
    }

    private companion object {
        const val LONGEST = 200
        const val MOST_NAMES = 4
        const val ASK_CONTACTS = 4711
        const val HOUR_MS = 3_600_000L
    }
}
