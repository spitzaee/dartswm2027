-- =====================================================================
-- DartsWM2027 – "Schlechtester Average R1": vorläufig Schlechtester
-- Der Admin trägt ein, wer bisher den schlechtesten Average in Runde 1 hat.
-- Alle anderen Spieler, deren Erstrundenspiel schon beendet ist, werden
-- in der Bonustipp-Übersicht durchgestrichen. Punkte gibt es weiterhin erst
-- über den endgültigen Wert "worst_avg_r1".
-- Einmalig im Supabase "SQL Editor" ausführen.
-- =====================================================================

alter table public.tournament_stats drop constraint if exists tournament_stats_key_check;
alter table public.tournament_stats add constraint tournament_stats_key_check check (key in
  ('total_180s','total_9darters','worst_avg_r1','worst_avg_r1_lead'));
insert into public.tournament_stats (key, value) values ('worst_avg_r1_lead', null) on conflict (key) do nothing;
