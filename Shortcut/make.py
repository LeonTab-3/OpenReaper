#!/usr/bin/env python3
"""Writes Shortcut/OpenReaper.cherri: OpenReaper's hands in Apple's Shortcuts app.

    python3 make.py > OpenReaper.cherri
    cherri OpenReaper.cherri --skip-sign --derive-uuids     (https://cherrilang.org)
    python3 make.py OpenReaper_unsigned.shortcut            (writes the WhatsApp action the way Apple reads it)

Apple gives these switches to shortcuts only. App/Hands.swift runs it with JSON:
    {"code": "U-...", "steps": [{"do": "wifi-off"}, {"do": "message", "to": "+49...", "text": "..."}]}
"whatsapp" takes the same words as "message" and uses WhatsApp's own send action.
Any app or web page may start a shortcut, so messages and calls go out untouched only with the code you
pasted when you added it. Without the code you press send yourself.
"""
import plistlib
import sys

WHATSAPP = {"BundleIdentifier": "net.whatsapp.WhatsApp", "Name": "WhatsApp", "TeamIdentifier": "57T9237FN3"}
APP = "IntentAppDefinition"
SWITCHES = {
    "wifi": "Wifi", "bluetooth": "Bluetooth", "airplane": "AirplaneMode", "cellular": "CellularData",
    "lowpower": "LowPowerMode", "rotation": "OrientationLock", "hotspot": "Hotspot",
    "nightshift": "NightShift", "truetone": "TrueTone", "voicecontrol": "VoiceControl",
}
OTHERS = {
    "quiet-on": "DNDOn()", "quiet-off": "DNDOff()", "dark-on": "darkMode()", "dark-off": "lightMode()",
    "media-play": "play()", "media-pause": "pause()", "media-next": "skipFwd()", "media-back": "skipBack()",
    "lock": "lockScreen()",
}
QUESTION = "Dein Code: Er ist schon kopiert, setz ihn hier ein. Ohne Code tippst du bei Nachrichten selbst auf Senden."


def when(name: str, *lines: str) -> str:
    body = "\n".join(f"\t\t\t{line}" for line in lines)
    return f'\t\tif @what == "{name}" {{\n{body}\n\t\t}}'


def shortcut() -> str:
    flips = [when(f"{key}-{state}", f"set{name}({value})") for key, name in SWITCHES.items() for state, value in (("on", "true"), ("off", "false"))]
    others = [when(key, call) for key, call in OTHERS.items()]
    steps = "\n".join(flips + others)
    return f"""// Made by make.py
#include 'actions/a11y'
#include 'actions/contacts'
#include 'actions/device'
#include 'actions/music'
#include 'actions/settings'
#include 'actions/sharing'
#include 'actions/web'
#define name OpenReaper
#define color red
#define glyph robot
#define inputs text
#question code "{QUESTION}" ""

const mine = text(code)
@said = "{{ShortcutInput}}"
if @said contains "steps" {{
	const order = getDictionary(@said)
	@given = "{{order['code']}}"
	@trusted = "no"
	if mine beginsWith "U-" {{
		if @given == mine {{
			@trusted = "yes"
		}}
	}}
	@steps = getValue(order, "steps")
	for step in @steps {{
		const item = getDictionary(step)
		@what = "{{item['do']}}"
{steps}
		if @what == "message" {{
			@to = "{{item['to']}}"
			@text = "{{item['text']}}"
			const people = getPhoneNumbers(@to)
			if @trusted == "yes" {{
				sendMessage(people, @text, false)
			}} else {{
				sendMessage(people, @text, true)
			}}
		}}
		if @what == "whatsapp" {{
			@to = "{{item['to']}}"
			@text = "{{item['text']}}"
			const friend = getPhoneNumbers(@to)
			if @trusted == "yes" {{
				rawAction("is.workflow.actions.sendmessage", {{
					"IntentAppDefinition": "WhatsApp",
					"WFSendMessageActionRecipients": friend,
					"WFSendMessageContent": "{{@text}}",
					"ShowWhenRun": false
				}})
			}}
		}}
		if @what == "call" {{
			@to = "{{item['to']}}"
			const person = getPhoneNumbers(@to)
			if @trusted == "yes" {{
				call(person)
			}}
		}}
	}}
}} else {{
	openURL("reaper://listen")
}}
"""


def plain_app(path: str) -> None:
    """Cherri can't write a plain dictionary. Without it the message would leave by iMessage instead."""
    with open(path, "rb") as file:
        made = plistlib.load(file)
    asks = [a for a in made["WFWorkflowActions"] if APP in a.get("WFWorkflowActionParameters", {})]
    if len(asks) != 1:
        sys.exit(f"expected one WhatsApp action, found {len(asks)}")
    actions = [{**a, "WFWorkflowActionParameters": {**a["WFWorkflowActionParameters"], APP: WHATSAPP}} if a in asks else a for a in made["WFWorkflowActions"]]
    with open(path, "wb") as file:
        plistlib.dump({**made, "WFWorkflowActions": actions}, file)


if len(sys.argv) > 1:
    plain_app(sys.argv[1])
else:
    print(shortcut(), end="")
