-- =====================================================================
-- DartsWM2027 – Datenbankschema (Supabase / Postgres)
-- Einmalig im Supabase-Dashboard unter "SQL Editor" ausführen.
-- =====================================================================

-- ---------- Profile (eins pro angemeldetem Mitspieler) ----------------
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  avatar_url   text,
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now()
);

-- Profil automatisch anlegen, sobald sich jemand per E-Mail-Link anmeldet
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(new.email, '@', 1));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Spieler (Darts-Profis) ------------------------------------
create table public.players (
  id             serial primary key,
  name           text not null,
  nickname       text,
  country_code   text,             -- z. B. ENG, NED, GER
  world_rank     int,
  photo_url      text,             -- Supabase Storage
  sofascore_id   bigint unique,    -- für den automatischen Abgleich
  stats          jsonb not null default '{}'::jsonb  -- average, 180er, checkout …
);

-- ---------- Runden ----------------------------------------------------
create table public.rounds (
  id           text primary key,   -- r1, r2, r3, r4, qf, sf, f
  name         text not null,
  sets_to_win  int  not null,      -- Best of 5 = 3, Best of 7 = 4 …
  sort_order   int  not null
);

insert into public.rounds values
  ('r1','1. Runde',3,1), ('r2','2. Runde',3,2), ('r3','3. Runde',4,3),
  ('r4','Achtelfinale',4,4), ('qf','Viertelfinale',5,5),
  ('sf','Halbfinale',6,6), ('f','Finale',7,7);

-- ---------- Spiele ----------------------------------------------------
create table public.matches (
  id                 serial primary key,
  round_id           text not null references public.rounds(id),
  bracket_pos        int  not null,   -- Position im Baum (1..64 in Runde 1)
  player1_id         int references public.players(id),
  player2_id         int references public.players(id),
  scheduled_at       timestamptz,     -- angesetzte Startzeit
  status             text not null default 'scheduled'
                     check (status in ('scheduled','live','finished','cancelled')),
  score1             int,
  score2             int,
  sofascore_event_id bigint unique,
  updated_at         timestamptz not null default now(),
  unique (round_id, bracket_pos)
);

-- Tippschluss: 30 Minuten vor angesetzter Startzeit (pro Spiel)
create function public.match_is_open(m_id int) returns boolean
language sql stable as $$
  select scheduled_at is not null
     and now() < scheduled_at - interval '30 minutes'
     and status = 'scheduled'
  from public.matches where id = m_id
$$;

-- ---------- Spieltipps ------------------------------------------------
create table public.tips (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  match_id   int  not null references public.matches(id) on delete cascade,
  score1     int  not null,
  score2     int  not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, match_id)
);

-- Nur gültige Satzergebnisse zulassen (z. B. 3:1, aber nicht 3:3 oder 2:1)
create function public.validate_tip() returns trigger
language plpgsql as $$
declare w int;
begin
  select r.sets_to_win into w
  from public.matches m join public.rounds r on r.id = m.round_id
  where m.id = new.match_id;
  if not ((new.score1 = w and new.score2 between 0 and w-1)
       or (new.score2 = w and new.score1 between 0 and w-1)) then
    raise exception 'Ungültiges Ergebnis für diese Runde';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger tips_validate before insert or update on public.tips
  for each row execute function public.validate_tip();

-- ---------- Bonusfragen & Bonustipps ----------------------------------
create table public.bonus_questions (
  id         serial primary key,
  label      text not null,          -- "Weltmeister", "Viertelfinalisten" …
  kind       text not null check (kind in ('player','players','yesno','number')),
  max_picks  int  not null default 1,
  points     int  not null default 0, -- Punkte je Treffer (Regeln folgen)
  locks_at   timestamptz not null,    -- i. d. R. Start des ersten WM-Spiels
  answer     jsonb,                   -- richtige Lösung, trägt Admin ein
  sort_order int not null default 0
);

create table public.bonus_tips (
  user_id     uuid not null references public.profiles(id) on delete cascade,
  question_id int  not null references public.bonus_questions(id) on delete cascade,
  answer      jsonb not null,         -- z. B. [12] oder [3,5,8,…] oder true
  updated_at  timestamptz not null default now(),
  primary key (user_id, question_id)
);

-- ---------- Punkte (4 exakt, 2 richtiger Sieger) ----------------------
create view public.tip_points as
select t.user_id, t.match_id,
  case
    when m.status <> 'finished' then null
    when t.score1 = m.score1 and t.score2 = m.score2 then 4
    when (t.score1 > t.score2) = (m.score1 > m.score2) then 2
    else 0
  end as points
from public.tips t join public.matches m on m.id = t.match_id;

create view public.leaderboard as
select p.id as user_id, p.display_name, p.avatar_url,
  coalesce(sum(tp.points),0)::int                    as points,
  count(*) filter (where tp.points = 4)::int         as exact_hits,
  count(*) filter (where tp.points is not null)::int as rated_tips
from public.profiles p
left join public.tip_points tp on tp.user_id = p.id
group by p.id;
-- Bonuspunkte kommen dazu, sobald die Regeln feststehen.

-- =====================================================================
-- Zugriffsrechte (Row Level Security) – wird auf dem SERVER geprüft,
-- Tricksen in der App ist damit nicht möglich.
-- =====================================================================
alter table public.profiles        enable row level security;
alter table public.players         enable row level security;
alter table public.rounds          enable row level security;
alter table public.matches         enable row level security;
alter table public.tips            enable row level security;
alter table public.bonus_questions enable row level security;
alter table public.bonus_tips      enable row level security;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- Lesen: alle angemeldeten Mitspieler
create policy "read profiles"  on public.profiles        for select to authenticated using (true);
create policy "read players"   on public.players         for select to authenticated using (true);
create policy "read rounds"    on public.rounds          for select to authenticated using (true);
create policy "read matches"   on public.matches         for select to authenticated using (true);
create policy "read bonus q"   on public.bonus_questions for select to authenticated using (true);

-- Eigenes Profil bearbeiten (Name, Profilbild) – Admin-Flag nicht änderbar
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid() and is_admin = (select is_admin from public.profiles where id = auth.uid()));

-- Tipps: eigene immer sehen, fremde erst nach Tippschluss (kein Abschreiben)
create policy "read tips" on public.tips for select to authenticated
  using (user_id = auth.uid() or not public.match_is_open(match_id));

-- Tipps abgeben/ändern nur bis 30 min vor Spielbeginn
create policy "insert own tip" on public.tips for insert to authenticated
  with check (user_id = auth.uid() and public.match_is_open(match_id));
create policy "update own tip" on public.tips for update to authenticated
  using (user_id = auth.uid() and public.match_is_open(match_id))
  with check (user_id = auth.uid() and public.match_is_open(match_id));

-- Bonustipps: gleiches Prinzip mit locks_at
create policy "read bonus tips" on public.bonus_tips for select to authenticated
  using (user_id = auth.uid() or now() >= (select locks_at from public.bonus_questions q where q.id = question_id));
create policy "insert own bonus" on public.bonus_tips for insert to authenticated
  with check (user_id = auth.uid() and now() < (select locks_at from public.bonus_questions q where q.id = question_id));
create policy "update own bonus" on public.bonus_tips for update to authenticated
  using (user_id = auth.uid() and now() < (select locks_at from public.bonus_questions q where q.id = question_id))
  with check (user_id = auth.uid());

-- Admin: Spieler, Spiele und Bonusfragen pflegen (manuelle Ergebnis-Eingabe)
create policy "admin players" on public.players         for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin matches" on public.matches         for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin bonus q" on public.bonus_questions for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Views mit den Rechten des Aufrufers auswerten
alter view public.tip_points  set (security_invoker = on);
alter view public.leaderboard set (security_invoker = on);

-- Live-Updates (Ergebnisse & Tabelle aktualisieren sich ohne Neuladen)
alter publication supabase_realtime add table public.matches, public.tips;
