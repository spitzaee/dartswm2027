-- =====================================================================
-- DartsWM2027 – Admin: Tipper anzeigen und entfernen
-- Einmalig im Supabase "SQL Editor" ausführen (nach 05_draw_import.sql).
-- =====================================================================

-- Liste aller Tipper inkl. E-Mail (nur für Admins)
create or replace function public.admin_list_users()
returns table (id uuid, email text, display_name text, avatar_url text, is_admin boolean,
               created_at timestamptz, last_sign_in_at timestamptz, tip_count bigint, bonus_count bigint)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  return query
    select p.id, u.email::text, p.display_name, p.avatar_url, p.is_admin, u.created_at, u.last_sign_in_at,
           (select count(*) from public.tips t where t.user_id = p.id),
           (select count(*) from public.bonus_tips b where b.user_id = p.id)
    from public.profiles p join auth.users u on u.id = p.id
    order by u.created_at;
end $$;

-- Tipper endgültig entfernen: Konto, Profil, Spiel- und Bonustipps (nicht rückgängig zu machen)
create or replace function public.admin_delete_user(target uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  if target = auth.uid() then raise exception 'Du kannst dich nicht selbst entfernen'; end if;
  delete from auth.users where id = target;  -- Profil und Tipps folgen per "on delete cascade"
end $$;

revoke all on function public.admin_list_users() from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
