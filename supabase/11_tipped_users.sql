-- Startseite: zeigt bei offenen Spielen, WER schon getippt hat (ohne das Ergebnis zu verraten).
-- Die Tipps selbst bleiben per RLS bis zum Tippschluss geheim.
-- Einmal im Supabase SQL-Editor ausführen.

create or replace function public.tipped_users(match_ids int[])
returns table (user_id uuid, match_id int)
language sql stable security definer set search_path = public as $$
  select t.user_id, t.match_id
  from public.tips t
  where t.match_id = any(match_ids)
    and auth.uid() is not null;
$$;

revoke all on function public.tipped_users(int[]) from public, anon;
grant execute on function public.tipped_users(int[]) to authenticated;
