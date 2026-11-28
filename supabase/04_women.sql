-- =====================================================================
-- DartsWM2027 – Bonuskategorie "Beste Frau"
-- Einmalig im Supabase "SQL Editor" ausführen (nach 03_bonus.sql).
-- =====================================================================

-- Spieler: Merkmal "Frau" für die Kategorie "Beste Frau"
alter table public.players add column if not exists is_female boolean not null default false;

-- Neue Kategorie 'women' bei den Bonustipps zulassen
alter table public.bonus_tips drop constraint if exists bonus_tips_category_check;
alter table public.bonus_tips add constraint bonus_tips_category_check check (category in
  ('champion','semis','german','outsider','world','debut','women','s180','nine'));
