"""Ergänzt den PDC-Order-of-Merit-Platz (Wikipedia-Modul, Quelle PDPA) für alle Spieler."""
import json
import re
import unicodedata
from pathlib import Path

ROOT = Path(__file__).parent
lua = (ROOT / "raw" / "pdc_rankings.lua").read_text(encoding="utf-8")
updated = re.search(r"data\.updated\s*=\s*\{\s*day = (\d+),\s*month = '(\w+)'\s*,\s*year = (\d+)", lua)


def norm(n):
    n = n.translate(str.maketrans({"ł": "l", "Ł": "L", "ø": "o", "Ø": "O", "ß": "ss", "æ": "ae"}))
    n = unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z]", "", n.lower())


# nur die aktuelle Tabelle (data.rankings), nicht die Vorwoche (data.rankingsold)
current = lua[lua.index("data.rankings = {"):lua.index("data.rankingsold")]
ranks = {norm(n): int(r) for n, r in re.findall(r'\{\s*"([^"]+)"\s*,\s*(\d+)\s*,', current)}
players = json.loads((ROOT / "raw" / "players_base.json").read_text(encoding="utf-8"))
missing = []
for p in players:
    p["world_rank"] = ranks.get(norm(p["name"]))
    if p["world_rank"] is None:
        missing.append(p["name"])

# Plausibilität: Gesetzte = Top 32
bad = [(p["name"], p["seed"], p["world_rank"]) for p in players if p["seed"] and p["seed"] != p["world_rank"]]
print(f"Rangliste Stand {updated.groups() if updated else '?'}: {len(ranks)} Einträge")
print(f"Mit Platz: {len(players) - len(missing)}, ohne Platz: {len(missing)}")
print("Ohne Platz:", missing)
print("Setzplatz != Rang:", bad)
(ROOT / "raw" / "players_ranked.json").write_text(json.dumps(players, ensure_ascii=False, indent=1), encoding="utf-8")
