# DartsWM2027 – Nächste Schritte

Stand: 24.11.2026 · Die App läuft lokal im Demo-Modus. Als Nächstes wird Supabase verbunden.

---

## Teil A – Supabase einrichten (ca. 10 Minuten, machst du selbst)

1. **Konto anlegen:** Auf **supabase.com** → „Start your project“ → mit E-Mail oder GitHub registrieren (kostenlos).
2. **Projekt erstellen:** „New project“
   - Name: `dartswm2027`
   - Datenbank-Passwort: selbst ausdenken und **sicher aufheben** (nicht an Claude schicken)
   - Region: **Central EU (Frankfurt)**
   - Tarif: **Free**
   - Danach 1–2 Minuten warten, bis das Projekt bereit ist.
3. **Datenbank anlegen:**
   - Links im Menü **SQL Editor** → „New query“
   - Die Datei `D:\DartsWM-Tippspiel\supabase\schema.sql` öffnen (z. B. mit dem Editor), **alles kopieren** und einfügen
   - Unten rechts auf **Run** klicken → Es sollte „Success. No rows returned“ erscheinen.
4. **Login-Adressen eintragen:**
   - Links **Authentication** → **URL Configuration**
   - **Site URL:** `http://localhost:3000`
   - Unter **Redirect URLs** hinzufügen: `http://localhost:3000/auth/callback`
   - Speichern.
5. **Zugangsdaten holen:**
   - Links unten **Project Settings** (Zahnrad) → **API** (bzw. „Data API“ / „API Keys“)
   - Notieren: **Project URL** (`https://xxxx.supabase.co`) und den **anon / publishable key**
   - ⚠️ **Nicht** weitergeben: den `service_role`- bzw. `secret`-Key und das Datenbank-Passwort.

## Teil B – Neue Claude-Session starten

6. In der Claude-App eine neue Session im Ordner **`D:\DartsWM-Tippspiel`** öffnen.
7. Diese Nachricht schicken (mit deinen Werten):

   > Weiter mit DartsWM2027 (siehe NAECHSTE-SCHRITTE.md). Supabase ist eingerichtet und schema.sql ist ausgeführt.
   > Project URL: https://…supabase.co
   > anon key: eyJ…

8. Claude legt dann `web/.env.local` an, startet die App und testet Login, Tippen und die Sperre.

## Teil C – Erster Login und Admin-Rechte

9. In der App (http://localhost:3000) mit deiner E-Mail anmelden → Link in der Mail anklicken.
10. Damit du Ergebnisse eintragen darfst, machst du dich zum Admin:
    Supabase → **SQL Editor** → Folgendes ausführen (deine E-Mail einsetzen):

    ```sql
    update public.profiles set is_admin = true
    where id = (select id from auth.users where email = 'DEINE@EMAIL.de');
    ```

    (Das kann Claude dir in der nächsten Session auch nochmal zeigen.)

---

## Was danach programmiert wird (Claude)

- [ ] Supabase verbinden und echten Login testen
- [ ] Profil: Name ändern und Profilbild hochladen
- [ ] Admin-Seite: Spieler, Spiele und Ergebnisse von Hand pflegen
- [ ] Nach der Auslosung: 128 Spieler + Turnierbaum importieren, Spielerfotos
- [ ] Bonustipps (Weltmeister, Finalisten, Halbfinalisten, Viertelfinalisten …) mit deinen Punkteregeln
- [ ] Automatischer Ergebnis-Abruf von SofaScore (alle 2–3 min während der Sessions)
- [ ] Online stellen (Vercel), damit die Kollegen per Link mitmachen können
- [ ] Optional: Push-Erinnerungen („Du hast noch nicht getippt!“)

## Gut zu wissen

- **App selbst starten** (ohne Claude): PowerShell öffnen und eingeben:
  `cd D:\DartsWM-Tippspiel\web` und dann `npm run dev` → im Browser **http://localhost:3000** öffnen. Beenden mit `Strg + C`.
- **Mockup ansehen:** `D:\DartsWM-Tippspiel\mockup\index.html` per Doppelklick öffnen.
- **Offene Entscheidungen von dir:** Punkteregeln für die Bonustipps (Spieltipps: 4 exakt / 2 richtiger Sieger stehen).
- Die WM beginnt Mitte Dezember. Die Auslosung kommt in Kürze – dann können Spieler und Baum importiert werden.
