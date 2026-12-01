"""Spitzname, freies Foto (mit Bildnachweis) und Geschlecht von den Wikipedia-Spielerseiten."""
import json
import re
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).parent
UA = "DartsWM-Tippspiel/1.0 (private prediction game)"
API = "https://en.wikipedia.org/w/api.php"


def api(params):
    params = {**params, "format": "json", "formatversion": "2"}
    req = urllib.request.Request(API + "?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def clean(text):
    text = re.sub(r"<ref[^>]*/>|<ref[^>]*>.*?</ref>", "", text, flags=re.S)
    text = re.sub(r"\{\{(?:nowrap|small)\|([^}]*)\}\}", r"\1", text)
    text = re.sub(r"\{\{[^}]*\}\}", "", text)
    text = re.sub(r"\[\[(?:[^|\]]+\|)?([^\]]+)\]\]", r"\1", text)
    text = re.sub(r"<br\s*/?>", " / ", text)
    text = re.sub(r"<[^>]+>|'''?", "", text)
    return text.strip().strip('"“”').strip()


def first_nick(n):
    """Mehrere Spitznamen -> der erste; leere oder kaputte Felder -> None"""
    n = re.split(r",| / |;", n)[0].strip().strip("'\"“”‘’").strip()
    return n if n and "=" not in n and "|" not in n else None


players = json.loads((ROOT / "raw" / "players_ranked.json").read_text(encoding="utf-8"))
with_article = [p for p in players if p["article"]]
info = {}

for i in range(0, len(with_article), 50):
    batch = with_article[i:i + 50]
    res = api({"action": "query", "titles": "|".join(p["article"] for p in batch), "redirects": 1,
               "prop": "pageimages|revisions|categories", "piprop": "name", "pilicense": "free",
               "rvprop": "content", "rvslots": "main", "cllimit": "max"})
    q = res["query"]
    redirects = {r["from"]: r["to"] for r in q.get("redirects", [])}
    normalized = {n["from"]: n["to"] for n in q.get("normalized", [])}
    pages = {pg["title"]: pg for pg in q["pages"]}
    for p in batch:
        t = normalized.get(p["article"], p["article"])
        t = redirects.get(t, t)
        pg = pages.get(t)
        if not pg or pg.get("missing"):
            continue
        content = pg.get("revisions", [{}])[0].get("slots", {}).get("main", {}).get("content", "")
        nick = re.search(r"^[ 	]*\|[ 	]*nickname[ 	]*=[ 	]*(.*)$", content, flags=re.M)
        cats = [c["title"] for c in pg.get("categories", [])]
        info[p["name"]] = {
            "nickname": first_nick(clean(nick.group(1))) if nick else None,
            "image": pg.get("pageimage"),
            "female": False,  # siehe Kategorie-Abfrage unten
            "female_hint": "she " in content.lower()[:3000] or " her " in content.lower()[:3000],
        }
    time.sleep(1)

# Frauen: Mitglieder der Kategorie "Professional Darts Corporation women's players"
women = set()
cont = {}
while True:
    res = api({"action": "query", "list": "categorymembers", "cmlimit": "500",
               "cmtitle": "Category:Professional Darts Corporation women's players", **cont})
    women |= {m["title"] for m in res["query"]["categorymembers"]}
    if "continue" not in res:
        break
    cont = res["continue"]
article_title = {}
for i in range(0, len(with_article), 50):
    batch = with_article[i:i + 50]
    res = api({"action": "query", "titles": "|".join(p["article"] for p in batch), "redirects": 1})
    q = res["query"]
    normalized = {n["from"]: n["to"] for n in q.get("normalized", [])}
    redirects = {r["from"]: r["to"] for r in q.get("redirects", [])}
    for p in batch:
        t = normalized.get(p["article"], p["article"])
        article_title[p["name"]] = redirects.get(t, t)
for name, t in article_title.items():
    if name in info:
        info[name]["female"] = t in women

# Bildnachweise der freien Fotos
files = sorted({v["image"] for v in info.values() if v["image"]})
credits = {}
for i in range(0, len(files), 50):
    res = api({"action": "query", "titles": "|".join("File:" + f for f in files[i:i + 50]),
               "prop": "imageinfo", "iiprop": "url|extmetadata", "iiurlwidth": "500"})
    for pg in res["query"]["pages"]:
        ii = (pg.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata", {})
        artist = clean(re.sub(r"<[^>]+>", "", meta.get("Artist", {}).get("value", "")))
        lic = meta.get("LicenseShortName", {}).get("value", "")
        credits[pg["title"].removeprefix("File:").replace(" ", "_")] = {
            "url": ii.get("thumburl") or ii.get("url"),
            "source": ii.get("descriptionurl"),
            "credit": " · ".join(x for x in [artist, lic, "Wikimedia Commons"] if x),
        }
    time.sleep(1)

for p in players:
    d = info.get(p["name"], {})
    p["nickname"] = d.get("nickname")
    c = credits.get((d.get("image") or "").replace(" ", "_"))
    p["photo_url"] = c["url"] if c else None
    p["photo_source"] = c["source"] if c else None
    p["photo_credit"] = c["credit"] if c else None
    p["is_female"] = bool(d.get("female"))
    p["_female_hint"] = bool(d.get("female_hint"))

print("Artikel gefunden:", len(info), "von", len(with_article))
print("Mit Spitzname:", sum(1 for p in players if p["nickname"]))
print("Mit freiem Foto:", sum(1 for p in players if p["photo_url"]))
print("Frauen (Kategorie):", [p["name"] for p in players if p["is_female"]])
print("Hinweis 'she/her' ohne Kategorie:", [p["name"] for p in players if p["_female_hint"] and not p["is_female"]])
(ROOT / "raw" / "players_details.json").write_text(json.dumps(players, ensure_ascii=False, indent=1), encoding="utf-8")
