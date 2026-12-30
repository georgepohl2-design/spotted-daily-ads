"""Makes the page people land on when someone shares an ad: ad/YYYY-MM-DD/index.html.

Usage: python3 scripts/build_share.py
Each ad needs a real page of its own, because Slack, WhatsApp and LinkedIn read the
page to make their preview (picture, brand, agency, line). Pages are made as soon as an
ad is lined up, so the link works the moment the ad is out.
"""
import json
from datetime import date
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://georgepohl2-design.github.io/spotted-daily-ads/"
STORE = ("https://chromewebstore.google.com/detail/spotted-dope-daily-ad-cam/elcfhpoicpelodmmkdbbpnnaklodlgfk"
         "?utm_source=shared-ad&utm_medium=share&utm_campaign=share-button")


def page(pick, template, gull):
    iso = pick["featureDate"]
    known = pick["agencyKey"] != "none"
    award = pick.get("award")
    kind = pick.get("format") or "ad"
    values = {
        "TITLE": f"{pick['brand']} by {pick['agency']}" if known else pick["brand"],
        "BLURB": pick["blurb"],
        "BRAND": pick["brand"],
        "CAMPAIGN": pick["campaign"],
        "LABEL": f"Throwback {date.fromisoformat(iso):%A}: still slaps" if pick.get("throwback") else f"Spotted {kind}",
        "SOURCE_URL": pick["source"]["url"],
        "SOURCE": f"{'Watch it on' if pick['source'].get('video') else 'See it on'} {pick['source']['name']}",
        "PAGE": f"{SITE}ad/{iso}/",
        "CARD": f"{SITE}cards/{iso}.png",
        "STORE": STORE,
        "EDITION": "old" if pick.get("throwback") else "new",
    }
    assert values["SOURCE_URL"].startswith("https://"), f"{iso}: the link isn't https"
    out = template
    for key, value in values.items():
        out = out.replace("{{" + key + "}}", escape(value))
    # These three hold tags of their own, so they are made here from escaped words.
    out = out.replace("{{BY}}", f"by <b>{escape(pick['agency'])}</b>" if known else "No agency found")
    out = out.replace("{{AWARD}}", f'<p class="award">{escape(award["prize"])} · {escape(award["show"])}</p>' if award else "")
    return out.replace("{{GULL}}", gull)


def main():
    template = (ROOT / "ad" / "template.html").read_text()
    # The gull without the icon's red square.
    gull = (ROOT / "icons" / "gull.svg").read_text()
    gull = gull[gull.index("<g"):gull.rindex("</svg>")]
    picks = json.loads((ROOT / "data" / "spotlights.json").read_text())["spotlights"]
    changed = 0
    for pick in picks:
        out = ROOT / "ad" / pick["featureDate"] / "index.html"
        html = page(pick, template, gull)
        if out.exists() and out.read_text() == html:
            continue
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(html)
        changed += 1
    print(f"{len(picks)} shared ad pages, {changed} new or changed")


if __name__ == "__main__":
    main()
