-- =====================================================================
-- DartsWM2027 – Automatische Ergebnisse (Bzzoiro Sports Data)
-- Einmalig im Supabase "SQL Editor" ausführen – VOR dem nächsten Online-Stellen.
-- =====================================================================

-- Woher das Ergebnis kommt: 'auto' (Abruf) oder 'manual' (Admin).
-- 'manual' wird vom automatischen Abruf nie überschrieben.
alter table public.matches add column if not exists result_source text
  check (result_source in ('auto', 'manual'));

-- ID des Spiels bei Bzzoiro (für einen stabilen Abgleich)
alter table public.matches add column if not exists ext_id bigint;

-- Bereits eingetragene Ergebnisse gelten als von Hand eingetragen
update public.matches set result_source = 'manual'
  where result_source is null and status <> 'scheduled';
