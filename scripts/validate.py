#!/usr/bin/env python3
"""Checks the Spotted. data files before they go live.

Run it from the repo folder:
    python3 scripts/validate.py            # checks the data
    python3 scripts/validate.py --links    # also checks every link still loads

It stops a bad pick going out: missing fields, a duplicate day, a weekend or
major-holiday pick, a fresh campaign that's more than four weeks old on the day it runs, a
throwback that isn't a major-award winner from the last year, a week with more
than two normal video or TV ads or no wildcard, or a link that isn't https. Tuesdays and
Thursdays must be throwbacks.
"""
import json
import sys
import urllib.request
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAX_AGE_DAYS = 28
# The award badge only shows for major awards. Shortlists, merits and finalists don't count.
MAJOR_SHOWS = ["Cannes Lions", "D&AD", "The One Show", "Clio", "Effie", "IPA Effectiveness", "Eurobest", "Epica", "LIA"]
MAJOR_PRIZES = ["grand prix", "titanium", "gold", "silver", "bronze", "pencil", "grand effie", "grand clio", "best of show"]
# What kind of idea it is. Not just ads: stunts, activations and gaming collabs count too.
FORMATS = ["ad", "stunt", "activation", "partnership", "brand collab", "gaming collab", "out of home",
           "influencer campaign", "affiliate", "creator series", "seeding", "SMS", "push notification", "app",
           "audio ad", "live selling", "social show", "clipping", "odd tactic"]
# When no agency is credited anywhere, the pick says so instead of guessing.
NO_AGENCY = "No agency found"
# Aim for one B2B pick every two to three weeks. Only a heads-up, never a blocker.
B2B_EVERY_DAYS = 21
# At most this many normal video/TV ads (no format, or "ad") in a Monday-to-Friday week,
# so odd tactics, stunts and partnerships get in. Counts from this week on.
MAX_FILMS_A_WEEK = 3
MIX_FROM = "2026-11-30"
# From this week on: at most two, and at least one wildcard, a pick most people won't have seen.
WILD_FROM = "2027-01-04"
MAX_FILMS_NOW = 2
# Every pick from this day on needs a "why it's good" line. It goes in the Slack message.
WHY_FROM = "2026-12-31"
MAX_WHY = 120
REQUIRED = ["featureDate", "brand", "agency", "agencyKey", "campaign", "blurb", "source"]
errors = []


def err(msg):
    errors.append(msg)


def d(s, where):
    try:
        return date.fromisoformat(s)
    except Exception:
        err(f"{where}: '{s}' is not a YYYY-MM-DD date")
        return None


def https(url, where, allow_none=False):
    if url is None and allow_none:
        return
    if not isinstance(url, str) or not url.startswith("https://"):
        err(f"{where}: link must start with https:// (got {url!r})")


def check_link(url):
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Spotted. link checker)"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception as e:  # noqa: BLE001
        return str(e)


spots = json.loads((ROOT / "data/spotlights.json").read_text())
quotes = json.loads((ROOT / "data/quotes.json").read_text())
league = json.loads((ROOT / "data/league.json").read_text())
TB_FROM = spots.get("throwbacksFrom", "9999-12-31")


def holidays(year):
    """Major holidays: the gull is chilling. Keep in step with holidayName() in lib/data.js."""
    a, b, c = year % 19, year // 100, year % 100
    h = (19 * a + b - b // 4 - (b - (b + 8) // 25 + 1) // 3 + 15) % 30
    l = (32 + 2 * (b % 4) + 2 * (c // 4) - h - c % 4) % 7
    n = h + l - 7 * ((a + 11 * h + 22 * l) // 451) + 114
    easter = date(year, n // 31, n % 31 + 1)
    return {date(year, 1, 1): "New Year's Day", easter - timedelta(days=2): "Good Friday",
            easter + timedelta(days=1): "Easter Monday", date(year, 12, 25): "Christmas Day",
            date(year, 12, 26): "Boxing Day"}


seen_days = set()
for i, s in enumerate(spots["spotlights"]):
    where = f"spotlight #{i + 1} ({s.get('brand', '?')})"
    for f in REQUIRED:
        if not s.get(f):
            err(f"{where}: missing '{f}'")
    tb = bool(s.get("throwback"))
    fd = d(s.get("featureDate", ""), where)
    cd = d(s["campaignDate"], where) if s.get("campaignDate") else None
    if not tb and not cd:
        err(f"{where}: missing 'campaignDate'")
    if fd:
        day = fd.strftime("%A")
        if day in ("Saturday", "Sunday"):
            err(f"{where}: no picks at weekends ({s['featureDate']} is a {day})")
        if fd in holidays(fd.year):
            err(f"{where}: no picks on major holidays ({s['featureDate']} is {holidays(fd.year)[fd]})")
        if tb and day not in ("Tuesday", "Thursday"):
            err(f"{where}: throwbacks only run on Tuesdays and Thursdays ({s['featureDate']} is a {day})")
        if not tb and day in ("Tuesday", "Thursday") and s["featureDate"] >= TB_FROM:
            err(f"{where}: {day}s are throwback days, mark it throwback: true or move it")
    if tb:
        aw = s.get("award") or {}
        if not aw:
            err(f"{where}: a throwback needs a major award")
        elif fd and not (isinstance(aw.get("year"), int) and 0 <= fd.year - aw["year"] <= 1):
            err(f"{where}: a throwback's award needs a 'year' from the last year or so")
    if fd and cd and not tb:
        if (fd - cd).days > MAX_AGE_DAYS:
            err(f"{where}: campaign is {(fd - cd).days} days old on its feature day (max {MAX_AGE_DAYS})")
        if cd > fd:
            err(f"{where}: campaignDate is after featureDate")
    if s.get("featureDate") in seen_days:
        err(f"{where}: two picks on {s['featureDate']}")
    seen_days.add(s.get("featureDate"))
    https(s.get("agencyUrl"), where, allow_none=True)
    src = s.get("source") or {}
    if not src.get("name"):
        err(f"{where}: source needs a name")
    https(src.get("url"), where)
    if len(s.get("blurb", "")) > 200:
        err(f"{where}: blurb is over 200 characters, keep it blunt")
    if not s.get("why") and s.get("featureDate", "") >= WHY_FROM:
        err(f"{where}: missing 'why', the one line on why it's good")
    if len(s.get("why") or "") > MAX_WHY:
        err(f"{where}: why is over {MAX_WHY} characters, keep it to one line")
    if s.get("agencyKey") and s["agencyKey"] not in league["agencies"]:
        err(f"{where}: agencyKey '{s['agencyKey']}' isn't listed in league.json agencies")
    if (s.get("agency") == NO_AGENCY) != (s.get("agencyKey") == "none"):
        err(f"{where}: use agency '{NO_AGENCY}' together with agencyKey 'none'")
    if "b2b" in s and not isinstance(s["b2b"], bool):
        err(f"{where}: b2b must be true or false")
    if "wildcard" in s and not isinstance(s["wildcard"], bool):
        err(f"{where}: wildcard must be true or false")
    if s.get("format") and s["format"] not in FORMATS:
        err(f"{where}: format must be one of {', '.join(FORMATS)} (got {s['format']!r})")
    if "points" in s and s["points"] not in (1, 2, 3):
        err(f"{where}: points must be 1, 2 or 3 (got {s['points']!r})")
    aw = s.get("award")
    if aw:
        show, prize = aw.get("show", ""), aw.get("prize", "")
        if not any(show.startswith(m) for m in MAJOR_SHOWS):
            err(f"{where}: award show '{show}' isn't a major show, leave award as null")
        if not any(p in prize.lower() for p in MAJOR_PRIZES):
            err(f"{where}: prize '{prize}' isn't a major prize (Grand Prix, Gold, Silver, Bronze, Pencil...), leave award as null")

films = {}
for s in spots["spotlights"]:
    fd = date.fromisoformat(s["featureDate"]) if s.get("featureDate", "") >= MIX_FROM else None
    if fd and s.get("format", "ad") == "ad":
        monday = date.fromordinal(fd.toordinal() - fd.weekday()).isoformat()
        films.setdefault(monday, []).append(s.get("brand", "?"))
for monday, brands in sorted(films.items()):
    most = MAX_FILMS_NOW if monday >= WILD_FROM else MAX_FILMS_A_WEEK
    if len(brands) > most:
        err(f"week of {monday}: {len(brands)} normal video/TV ads ({', '.join(brands)}). Max {most}: swap one for a stunt, activation, partnership or collab")

weeks = {}
for s in spots["spotlights"]:
    if s.get("featureDate", "") >= WILD_FROM:
        fd = date.fromisoformat(s["featureDate"])
        weeks.setdefault((fd - timedelta(days=fd.weekday())).isoformat(), []).append(s)
for monday, picks in sorted(weeks.items()):
    if not any(s.get("wildcard") for s in picks):
        err(f"week of {monday}: no wildcard. Mark one pick most people won't have seen with wildcard: true, or go and find one")

for i, q in enumerate(quotes["quotes"]):
    where = f"quote #{i + 1}"
    for f in ["text", "person", "source"]:
        if not q.get(f):
            err(f"{where}: missing '{f}' (every quote needs a checked source)")
    https(q.get("link"), where, allow_none=True)

for i, w in enumerate(league["wins"]):
    where = f"award win #{i + 1} ({w.get('work', '?')})"
    if w.get("agencyKey") not in league["agencies"]:
        err(f"{where}: unknown agencyKey '{w.get('agencyKey')}'")
    if w.get("show") not in league["showsCounted"]:
        err(f"{where}: show '{w.get('show')}' isn't in showsCounted")

if "--links" in sys.argv:
    urls = [s["source"]["url"] for s in spots["spotlights"]]
    urls += [s["agencyUrl"] for s in spots["spotlights"] if s.get("agencyUrl")]
    urls += [q["link"] for q in quotes["quotes"] if q.get("link")]
    for url in sorted(set(urls)):
        status = check_link(url)
        ok = status == 200
        print(f"{'ok ' if ok else 'BAD'} {status} {url}")
        # 403, 202 and 429 = the site blocks or slows down robots, but the page works in a browser
        if status not in (200, 202, 403, 429):
            err(f"link problem ({status}): {url}")

if errors:
    print("\nNope. Fix these first:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
b2b = sorted(s["featureDate"] for s in spots["spotlights"] if s.get("b2b"))
last = max(s["featureDate"] for s in spots["spotlights"])
if not b2b or (date.fromisoformat(last) - date.fromisoformat(b2b[-1])).days > B2B_EVERY_DAYS:
    print(f"Heads up: no B2B pick in the last {B2B_EVERY_DAYS} days of picks. Add one if you find something genuinely good.")
n_tb = sum(1 for s in spots["spotlights"] if s.get("throwback"))
print(f"All good: {len(spots['spotlights'])} picks ({n_tb} throwbacks), {len(quotes['quotes'])} quotes, {len(league['wins'])} awards.")
