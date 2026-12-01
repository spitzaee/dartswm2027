"""Erzeugt aus den gesammelten Daten:
- draw/PRUEFLISTE.md  (Tabelle zum Durchsehen)
- supabase/05_draw_import.sql  (Import in Supabase)
"""
import json
from pathlib import Path

ROOT = Path(__file__).parent
players = json.loads((ROOT / "raw" / "players_final.json").read_text(encoding="utf-8"))
matches = json.loads((ROOT / "raw" / "round1.json").read_text(encoding="utf-8"))
by_name = {p["name"]: p for p in players}


def q(v):
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


# ---------- Prüfliste ----------
rows = sorted(players, key=lambda p: (p["world_rank"] or 999, p["name"]))
md = ["# DartsWM2027 – Prüfliste Auslosung", "",
      "Quelle: Wikipedia (Artikel *2027 PDC World Darts Championship*, Spielerseiten, PDC-Rangliste Stand 29.11.2026).", "",
      f"**{len(players)} Spieler · {len(matches)} Erstrundenspiele · "
      f"{sum(p['is_female'] for p in players)} Spielerinnen · {sum(p['is_debutant'] for p in players)} Debütanten · "
      f"{sum(bool(p['photo_url']) for p in players)} freie Fotos**", "",
      "Bitte vor allem die Spalten **Frau** und **Debütant** prüfen.", "",
      "## Spieler", "",
      "| Rang | Setzpl. | Spieler | Land | Spitzname | Frau | Debütant | Foto |",
      "|---:|---:|---|---|---|:-:|:-:|:-:|"]
for p in rows:
    md.append(f"| {p['world_rank'] or '–'} | {p['seed'] or ''} | {p['name']} | {p['country_code']} | {p['nickname'] or ''} | "
              f"{'♀' if p['is_female'] else ''} | {'✨' if p['is_debutant'] else ''} | {'📷' if p['photo_url'] else ''} |")
md += ["", "## 1. Runde (Turnierbaum von oben nach unten)", "", "| Pos. | Sektion | Spieler 1 | Spieler 2 |", "|---:|---:|---|---|"]
for m in matches:
    s1 = by_name[m["p1"]]["seed"]
    s2 = by_name[m["p2"]]["seed"]
    md.append(f"| {m['bracket_pos']} | {m['section']} | {m['p1']}{f' ({s1})' if s1 else ''} | {m['p2']}{f' ({s2})' if s2 else ''} |")
(ROOT / "PRUEFLISTE.md").write_text("\n".join(md) + "\n", encoding="utf-8")

# ---------- SQL ----------
sql = [
    "-- =====================================================================",
    "-- DartsWM2027 – Import der Auslosung (128 Spieler, 64 Erstrundenspiele)",
    "-- Erzeugt von draw/build_import.py aus Wikipedia-Daten (Stand 1.12.2026).",
    "-- Einmalig im Supabase \"SQL Editor\" ausführen (nach 04_women.sql).",
    "-- Startzeiten bleiben leer – die Spiele sind erst tippbar, wenn eine Zeit eingetragen ist.",
    "-- =====================================================================",
    "",
    "-- Neue Felder: Bildnachweis für Wikipedia-Fotos",
    "alter table public.players add column if not exists photo_credit text;",
    "alter table public.players add column if not exists photo_source text;",
    "",
    "-- Neue Bonuskategorie \"Schlechtester Average in Runde 1\"",
    "alter table public.bonus_tips drop constraint if exists bonus_tips_category_check;",
    "alter table public.bonus_tips add constraint bonus_tips_category_check check (category in",
    "  ('champion','semis','german','outsider','world','debut','women','worstr1','s180','nine'));",
    "alter table public.tournament_stats drop constraint if exists tournament_stats_key_check;",
    "alter table public.tournament_stats add constraint tournament_stats_key_check check (key in",
    "  ('total_180s','total_9darters','worst_avg_r1'));",
    "insert into public.tournament_stats (key, value) values ('worst_avg_r1', null) on conflict (key) do nothing;",
    "",
    "-- Spieler eindeutig nach Namen (damit der Import nicht doppelt anlegt)",
    "create unique index if not exists players_name_key on public.players (name);",
    "",
    "begin;",
    "",
    "-- Spieler (bestehende mit gleichem Namen werden aktualisiert)",
    "insert into public.players (name, nickname, country_code, world_rank, photo_url, photo_credit, photo_source, is_debutant, is_female) values",
]
vals = [f"  ({q(p['name'])}, {q(p['nickname'])}, {q(p['country_code'])}, {q(p['world_rank'])}, {q(p['photo_url'])}, "
        f"{q(p['photo_credit'])}, {q(p['photo_source'])}, {q(p['is_debutant'])}, {q(p['is_female'])})" for p in rows]
sql.append(",\n".join(vals))
sql += [
    "on conflict (name) do update set nickname = excluded.nickname, country_code = excluded.country_code,",
    "  world_rank = excluded.world_rank, photo_url = excluded.photo_url, photo_credit = excluded.photo_credit,",
    "  photo_source = excluded.photo_source, is_debutant = excluded.is_debutant, is_female = excluded.is_female;",
    "",
    "-- 1. Runde: Position im Baum 1–64 (Sieger von 1+2 treffen in Runde 2 auf Position 1 usw.)",
    "insert into public.matches (round_id, bracket_pos, player1_id, player2_id) values",
]
mvals = [f"  ('r1', {m['bracket_pos']}, (select id from public.players where name = {q(m['p1'])}), "
         f"(select id from public.players where name = {q(m['p2'])}))" for m in matches]
sql.append(",\n".join(mvals))
sql += [
    "on conflict (round_id, bracket_pos) do update set player1_id = excluded.player1_id, player2_id = excluded.player2_id;",
    "",
    "commit;",
    "",
    "-- Kontrolle: sollte 128 und 64 ergeben",
    "select (select count(*) from public.players) as spieler, (select count(*) from public.matches where round_id = 'r1') as spiele_runde1;",
]
(ROOT.parent / "supabase" / "05_draw_import.sql").write_text("\n".join(sql) + "\n", encoding="utf-8")
print("Prüfliste und SQL erzeugt:", len(players), "Spieler,", len(matches), "Spiele")
