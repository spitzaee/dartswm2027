"""WM-Debütant = Spieler taucht in keinem früheren PDC-WM-Artikel (1994–2026) auf Wikipedia auf."""
import json
import re
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).parent
UA = "DartsWM-Tippspiel/1.0 (private prediction game)"
API = "https://en.wikipedia.org/w/api.php"


def api(params):
    params = {**params, "format": "json", "formatversion": "2"}
    req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def norm(n):
    n = n.translate(str.maketrans({"ł": "l", "Ł": "L", "ø": "o", "Ø": "O", "ß": "ss", "æ": "ae"}))
    n = unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()
    n = re.sub(r"\s*\(.*?\)", "", n)  # "(darts player)" entfernen
    return re.sub(r"[^a-z]", "", n.lower())


titles = [f"{y} PDC World Darts Championship" for y in range(1994, 2027)]
seen_names = set()
found_pages = []
cache = ROOT / "raw" / "previous_wcs.json"
if cache.exists():
    texts = json.loads(cache.read_text(encoding="utf-8"))
else:
    texts = {}
    for i in range(0, len(titles), 10):
        res = api({"action": "query", "titles": "|".join(titles[i:i + 10]), "redirects": 1,
                   "prop": "revisions", "rvprop": "content", "rvslots": "main"})
        for pg in res["query"]["pages"]:
            if pg.get("missing"):
                continue
            texts[pg["title"]] = pg["revisions"][0]["slots"]["main"]["content"]
        time.sleep(1)
    cache.write_text(json.dumps(texts, ensure_ascii=False), encoding="utf-8")

for title, text in texts.items():
    found_pages.append(title)
    # Nur der Teilnehmer-/Baum-Bereich zählt nicht – wir nehmen alle Spielernamen der Seite:
    for m in re.finditer(r"\[\[([^|\]#]+)(?:\|([^\]]+))?\]\]", text):
        seen_names.add(norm(m.group(1)))
        if m.group(2):
            seen_names.add(norm(m.group(2)))
    for m in re.finditer(r"\{\{(?:PDCFlag|flagathlete)\|(?:txt=)?([^|}]+)", text):
        seen_names.add(norm(m.group(1)))

# Manuelle Korrekturen nach Prüfung (frühere WM-Teilnahme fehlt auf Wikipedia)
NOT_DEBUTANT = {"Rob Owen"}

players = json.loads((ROOT / "raw" / "players_details.json").read_text(encoding="utf-8"))
for p in players:
    keys = {norm(p["name"])}
    if p.get("article"):
        keys.add(norm(p["article"]))
    p["is_debutant"] = not (keys & seen_names) and p["name"] not in NOT_DEBUTANT

print("Frühere WM-Artikel gefunden:", len(found_pages), "->", found_pages[0], "…", found_pages[-1])
deb = [p["name"] for p in players if p["is_debutant"]]
print(f"Debütanten ({len(deb)}):", deb)
(ROOT / "raw" / "players_final.json").write_text(json.dumps(players, ensure_ascii=False, indent=1), encoding="utf-8")
