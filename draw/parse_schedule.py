"""Liest den Spielplan (Wikipedia, Abschnitt "Schedule") und erzeugt supabase/07_schedule.sql.

Jedes Spiel bekommt die Startzeit seiner Session (GMT = UTC) und die Spielnummer der PDC
für die Reihenfolge innerhalb der Session. Zugeordnet wird über die beiden Spielernamen.
"""
import json
import re
import unicodedata
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).parent
wiki = (ROOT / "raw" / "wc2027.wiki").read_text(encoding="utf-8")
sched = wiki[wiki.index("==Schedule=="):wiki.index("==Draw==")]
round1 = json.loads((ROOT / "raw" / "round1.json").read_text(encoding="utf-8"))


def norm(n):
    n = n.translate(str.maketrans({"ł": "l", "Ł": "L", "ø": "o", "Ø": "O", "ß": "ss", "æ": "ae"}))
    n = unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()
    n = re.sub(r"\s*\(.*?\)", "", n)
    return re.sub(r"[^a-z]", "", n.lower())


def player_name(cell):
    cell = cell.strip()
    lk = re.search(r"\[\[(?:[^|\]]+\|)?([^\]]+)\]\]", cell)
    return (lk.group(1) if lk else re.sub(r"'''|\{\{[^}]*\}\}", "", cell)).strip()


rows = []
day = None
time = None
for line in sched.splitlines():
    d = re.search(r"title=\w+, (\d{1,2} \w+ \d{4})\}\}", line)
    if d:
        day = datetime.strptime(d.group(1), "%d %B %Y").date()
    t = re.search(r"session \((\d{1,2}):(\d{2}) GMT\)", line)
    if t:
        time = (int(t.group(1)), int(t.group(2)))
    m = re.match(r"\|\s*'''(\d+)'''\s*\|\|(.*)", line)
    if m and day and time:
        cells = [c for c in m.group(2).split("||")]
        cells = [c for c in cells if not re.fullmatch(r'\s*(rowspan="\d+"\s*\|\s*\d+|style="[^"]*"\s*\|\s*)?\s*', c) or "[[" in c]
        names = [player_name(c) for c in cells if player_name(c) and not re.fullmatch(r"[\d\s]*", player_name(c))]
        rows.append({"no": int(m.group(1)), "start": f"{day.isoformat()}T{time[0]:02d}:{time[1]:02d}:00Z", "names": names[:2]})

by_pair = {frozenset((norm(r["p1"]), norm(r["p2"]))): r for r in round1}
matched, unmatched = [], []
for r in rows:
    if len(r["names"]) < 2:
        continue  # spätere Runden: Paarungen noch offen
    key = frozenset(norm(n) for n in r["names"])
    m = by_pair.get(key)
    (matched if m else unmatched).append((r, m))

print(f"Spielplan-Zeilen: {len(rows)}, mit Paarung: {len(matched) + len(unmatched)}, zugeordnet: {len(matched)}")
print("Nicht zugeordnet:", [r["names"] for r, _ in unmatched])
missing = [m for m in round1 if m not in [x for _, x in matched]]
print("Erstrundenspiele ohne Termin:", [(m["p1"], m["p2"]) for m in missing])


def q(s):
    return "'" + s.replace("'", "''") + "'"


sql = [
    "-- =====================================================================",
    "-- DartsWM2027 – Startzeiten 1. Runde (Session-Start, GMT/UTC) + PDC-Spielnummer",
    "-- Erzeugt von draw/parse_schedule.py aus dem Wikipedia-Spielplan.",
    "-- Einmalig im Supabase \"SQL Editor\" ausführen. Tippschluss je Spiel = 30 min vor Sessionbeginn.",
    "-- =====================================================================",
    "",
    "alter table public.matches add column if not exists match_no int;",
    "",
    "begin;",
]
for r, m in sorted(matched, key=lambda x: x[0]["no"]):
    sql.append(f"update public.matches set scheduled_at = '{r['start']}', match_no = {r['no']} "
               f"where round_id = 'r1' and bracket_pos = {m['bracket_pos']};  -- {m['p1']} – {m['p2']}")
sql += [
    "commit;",
    "",
    "-- Kontrolle: sollte 64 Spiele mit Termin zeigen, erstes am 11.12. um 19:00 UTC (20:00 bei uns)",
    "select count(*) as mit_termin, min(scheduled_at) as erstes_spiel from public.matches where round_id = 'r1' and scheduled_at is not null;",
]
(ROOT.parent / "supabase" / "07_schedule.sql").write_text("\n".join(sql) + "\n", encoding="utf-8")
print("SQL geschrieben:", len(matched), "Updates")
