"""Makes the Slack and Teams picture for each ad: cards/YYYY-MM-DD.png (1200x600).

Usage: python3 scripts/build_cards.py [--all]   Without --all it only makes missing ones,
and remakes any whose ad was swapped or corrected (cards/made.json remembers what each was made from).
Needs Google Chrome. Set CHROME to its path if it isn't in the usual place.
"""
import hashlib, json, os, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
MAC = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
CHROME = os.environ.get("CHROME") or shutil.which("google-chrome") or MAC
KEEP = ("brand", "agency", "agencyKey", "campaign", "award", "throwback")


def stamp(pick):
    return hashlib.sha256(json.dumps({k: pick.get(k) for k in KEEP}, sort_keys=True).encode()).hexdigest()[:12]


def shoot(pick, gull):
    out = ROOT / "cards" / f"{pick['featureDate']}.png"
    data = dict({k: pick.get(k) for k in KEEP}, gull=gull)
    url = "file://" + quote(str(ROOT / "cards" / "card.html")) + "#" + quote(json.dumps(data), safe="")
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", f"--user-data-dir={tmp}", "--force-device-scale-factor=1",
                        "--window-size=1200,600", "--virtual-time-budget=8000", f"--screenshot={out}", url], check=True, capture_output=True, timeout=60)
    return out


def main():
    gull = (ROOT / "icons" / "gull.svg").read_text()
    picks = json.loads((ROOT / "data" / "spotlights.json").read_text())["spotlights"]
    book = ROOT / "cards" / "made.json"
    made = json.loads(book.read_text()) if book.exists() else {}
    todo = [p for p in picks if "--all" in sys.argv or made.get(p["featureDate"]) != stamp(p)
            or not (ROOT / "cards" / f"{p['featureDate']}.png").exists()]
    with ThreadPoolExecutor(4) as pool:
        for out in pool.map(lambda p: shoot(p, gull), todo):
            print(out.name)
    book.write_text(json.dumps({p["featureDate"]: stamp(p) for p in picks}, indent=1) + "\n")


if __name__ == "__main__":
    main()
