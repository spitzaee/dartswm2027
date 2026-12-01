"""Liest Spieler und Erstrunden-Baum aus dem Wikipedia-Wikitext (raw/wc2027.wiki).

Ausgabe: raw/players_base.json, raw/round1.json
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).parent
wiki = (ROOT / "raw" / "wc2027.wiki").read_text(encoding="utf-8")

# ---------- Qualifikantenlisten: Name, Wikipedia-Artikel, Land ----------
quals = wiki[wiki.index("===List of qualifiers==="):wiki.index("==Schedule==")]
players = {}
for m in re.finditer(r"\{\{flagathlete\|(.+?)\|([A-Z]{3})\}\}", quals):
    raw, cc = m.group(1), m.group(2)
    link = re.match(r"\[\[([^|\]]+)(?:\|([^\]]+))?\]\]", raw)
    if link:
        article, name = link.group(1), link.group(2) or link.group(1)
    else:
        article, name = None, raw.strip()
    cc = {"PHL": "PHI", "LVA": "LAT"}.get(cc, cc)
    players[name] = {"name": name, "article": article, "country_code": cc}

# Setzliste = PDC-Order-of-Merit-Top-32 in Reihenfolge
oom = quals[quals.index("'''PDC Order of Merit'''"):quals.index("'''Pro Tour Order of Merit'''")]
oom_names = [players_name for players_name in re.findall(r"\{\{flagathlete\|(?:\[\[[^|\]]+\|)?\[?\[?([^|\]\}]+)", oom)]

# ---------- Baum: 8 Sektionen à 16 Spieler (8 Erstrundenspiele) ----------
draw = wiki[wiki.index("==Draw=="):wiki.index("== Notes ==")]
sections = re.split(r"====Section (\d)====", draw)[1:]
matches = []
seeds = {}
for i in range(0, len(sections), 2):
    sec = int(sections[i])
    body = sections[i + 1]
    teams = {}
    for m in re.finditer(r"\|\s*RD1-team(\d\d)\s*=\s*([^\n]*)", body):
        val = m.group(2)
        pf = re.search(r"\{\{PDCFlag\|([^}]*)\}\}", val)
        if pf:
            args = pf.group(1).split("|")
            txt = next((a[4:] for a in args if a.startswith("txt=")), None)
            name = txt or args[0]
        else:  # z. B. {{flagicon|IRL}} [[Brendan Dolan]]
            lk = re.search(r"\[\[(?:[^|\]]+\|)?([^\]]+)\]\]", val)
            name = lk.group(1) if lk else val
        teams[int(m.group(1))] = name.strip()
    for m in re.finditer(r"\|\s*RD1-seed(\d\d)\s*=\s*([^\n|]*)", body):
        s = m.group(2).strip()
        if s.isdigit():
            seeds[teams[int(m.group(1))]] = int(s)
    for k in range(1, 9):
        matches.append({"bracket_pos": (sec - 1) * 8 + k, "section": sec,
                        "p1": teams[2 * k - 1], "p2": teams[2 * k]})

# ---------- Namen im Baum auf die Schreibweise der Liste abbilden (Akzente, Apostrophe) ----------
import unicodedata
def norm(n):
    n = n.translate(str.maketrans({"ł": "l", "Ł": "L", "ø": "o", "Ø": "O", "ß": "ss", "æ": "ae"}))
    n = unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z]", "", n.lower())
by_norm = {norm(n): n for n in players}
for mt in matches:
    for k in ("p1", "p2"):
        mt[k] = by_norm.get(norm(mt[k]), mt[k])
seeds = {by_norm.get(norm(n), n): s for n, s in seeds.items()}

# ---------- Prüfen ----------
in_draw = {n for mt in matches for n in (mt["p1"], mt["p2"])}
missing_in_list = sorted(in_draw - players.keys())
missing_in_draw = sorted(players.keys() - in_draw)
print(f"Qualifikanten: {len(players)}, im Baum: {len(in_draw)}, Spiele: {len(matches)}, Gesetzte: {len(seeds)}")
print("Im Baum, aber nicht in Liste:", missing_in_list)
print("In Liste, aber nicht im Baum:", missing_in_draw)

for name, p in players.items():
    p["seed"] = seeds.get(name)

(ROOT / "raw" / "players_base.json").write_text(json.dumps(list(players.values()), ensure_ascii=False, indent=1), encoding="utf-8")
(ROOT / "raw" / "round1.json").write_text(json.dumps(matches, ensure_ascii=False, indent=1), encoding="utf-8")
