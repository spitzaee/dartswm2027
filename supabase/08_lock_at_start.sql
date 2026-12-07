-- =====================================================================
-- DartsWM2027 – Tippschluss genau zur Session-Startzeit (statt 30 min vorher)
-- Einmalig im Supabase "SQL Editor" ausführen.
-- =====================================================================

-- Spieltipps: offen bis zur angesetzten Startzeit des Spiels (= Session-Start)
create or replace function public.match_is_open(m_id int) returns boolean
language sql stable as $$
  select scheduled_at is not null
     and now() < scheduled_at
     and status = 'scheduled'
  from public.matches where id = m_id
$$;

-- Bonustipps: offen bis zum Beginn des ersten WM-Spiels
create or replace function public.bonus_open() returns boolean
language sql stable as $$
  select coalesce(now() < (select min(scheduled_at) from public.matches), true)
$$;
