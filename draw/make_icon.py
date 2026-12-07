"""Erzeugt das App-Icon: Dartpfeil schräg in Koralle auf Mitternachtsblau.

Ausgabe (web/public): icon.svg, icon-512.png, icon-192.png, apple-touch-icon.png (180)
Alle Formen liegen innerhalb der "Maskable"-Schutzzone (Kreis mit 40 % Radius),
damit Android/iOS beim Abrunden nichts abschneiden.
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).parent.parent / "web" / "public"
BG = "#002941"      # Mitternachtsblau
FG = "#FD6E6E"      # Koralle
CUT = "#002941"     # Rillen im Barrel
S = 512             # Bezugsgröße

# Pfeil in lokalen Koordinaten: x entlang der Achse (0 = Spitze), y quer dazu
L = 372
tip = [(0, 0), (64, -3.5), (64, 3.5)]                                  # Spitze
barrel = [(60, -15), (70, -19), (170, -19), (180, -15),
          (180, 15), (170, 19), (70, 19), (60, 15)]                    # Barrel
grooves = [(96, 108), (118, 130), (140, 152)]                          # Griffrillen
shaft = [(178, -7), (262, -7), (262, 7), (178, 7)]                     # Schaft
flight = [(248, 0), (300, -58), (L, -58), (334, 0), (L, 58), (300, 58)]  # Flight (Kreuz, seitlich gesehen)

ANGLE = math.radians(-45)   # Spitze unten links, Flight oben rechts
CX = CY = S / 2


def place(pts, scale=1.0):
    out = []
    for x, y in pts:
        x -= L / 2
        rx = x * math.cos(ANGLE) - y * math.sin(ANGLE)
        ry = x * math.sin(ANGLE) + y * math.cos(ANGLE)
        out.append(((CX + rx) * scale, (CY + ry) * scale))
    return out


def groove_poly(a, b):
    return [(a, -19), (b, -19), (b, 19), (a, 19)]


def svg():
    def poly(pts, fill):
        d = " ".join(f"{x:.1f},{y:.1f}" for x, y in place(pts))
        return f'  <polygon points="{d}" fill="{fill}"/>'
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}">',
             f'  <rect width="{S}" height="{S}" fill="{BG}"/>',
             poly(flight, FG), poly(shaft, FG), poly(barrel, FG), poly(tip, FG)]
    parts += [poly(groove_poly(a, b), CUT) for a, b in grooves]
    parts.append("</svg>")
    return "\n".join(parts) + "\n"


def png(size, path):
    k = 4  # Supersampling für glatte Kanten
    big = S * k
    img = Image.new("RGB", (big, big), BG)
    d = ImageDraw.Draw(img)
    for shape in (flight, shaft, barrel, tip):
        d.polygon(place(shape, k), fill=FG)
    for a, b in grooves:
        d.polygon(place(groove_poly(a, b), k), fill=CUT)
    img.resize((size, size), Image.LANCZOS).save(path, optimize=True)


# Schutzzone prüfen
radius = max(math.hypot(x - CX, y - CY) for shape in (tip, barrel, shaft, flight) for x, y in place(shape))
print(f"Größter Abstand vom Mittelpunkt: {radius:.0f}px (Schutzzone 205px)")

(OUT / "icon.svg").write_text(svg(), encoding="utf-8")
png(512, OUT / "icon-512.png")
png(192, OUT / "icon-192.png")
png(180, OUT / "apple-touch-icon.png")
print("Icons geschrieben nach", OUT)
