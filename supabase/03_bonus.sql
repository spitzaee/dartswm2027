-- =====================================================================
-- DartsWM2027 – Bonustipps (ersetzt die alten Tabellen bonus_questions/bonus_tips)
-- Einmalig im Supabase "SQL Editor" ausführen (nach schema.sql und 02_storage.sql).
-- Die Kategorien und Punkte stehen im App-Code (web/src/lib/bonus.ts).
-- =====================================================================

-- Spieler: Merkmal "WM-Debütant" für die Debütanten-Kategorie
alter table public.players add column if not exists is_debutant boolean not null default false;

-- Alte, noch leere Bonus-Tabellen entfernen
drop table if exists public.bonus_tips;
drop table if exists public.bonus_questions;

-- Bonustipps: pro Mitspieler und Kategorie eine Zeile
create table public.bonus_tips (
  user_id      uuid not null references public.profiles(id) on delete cascade,
  category     text not null check (category in
                 ('champion','semis','german','outsider','world','debut','s180','nine')),
  player_ids   int[] not null default '{}',   -- gewählte Spieler (max. 4)
  number_value int check (number_value between 0 and 9999), -- Schätzungen (180er, 9-Darter)
  updated_at   timestamptz not null default now(),
  primary key (user_id, category),
  check (cardinality(player_ids) <= 4)
);

-- Turnier-Zahlen für die Schätzfragen (trägt der Admin ein)
create table public.tournament_stats (
  key        text primary key check (key in ('total_180s','total_9darters')),
  value      int check (value >= 0),
  updated_at timestamptz not null default now()
);
insert into public.tournament_stats (key, value) values ('total_180s', null), ('total_9darters', null);

-- Bonustipps sind offen bis 30 min vor dem ersten WM-Spiel
create function public.bonus_open() returns boolean
language sql stable as $$
  select coalesce(now() < (select min(scheduled_at) from public.matches) - interval '30 minutes', true)
$$;

alter table public.bonus_tips       enable row level security;
alter table public.tournament_stats enable row level security;

-- Eigene Bonustipps immer sehen, fremde erst nach dem Tippschluss
create policy "read bonus tips" on public.bonus_tips for select to authenticated
  using (user_id = auth.uid() or not public.bonus_open());
create policy "insert own bonus" on public.bonus_tips for insert to authenticated
  with check (user_id = auth.uid() and public.bonus_open());
create policy "update own bonus" on public.bonus_tips for update to authenticated
  using (user_id = auth.uid() and public.bonus_open())
  with check (user_id = auth.uid() and public.bonus_open());
create policy "delete own bonus" on public.bonus_tips for delete to authenticated
  using (user_id = auth.uid() and public.bonus_open());

create policy "read stats"  on public.tournament_stats for select to authenticated using (true);
create policy "admin stats" on public.tournament_stats for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
