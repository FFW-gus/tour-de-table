begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table private.catalog_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table private.catalog_admins enable row level security;

create function private.game_rules_valid(r jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
declare k text; v numeric; item jsonb;
begin
  if jsonb_typeof(r) is distinct from 'object' or octet_length(r::text)>3500
    or not (r ?& array['name','icon','color','min','max','limit','target','low','negative','ties','quick','bonus','penalty'])
    or (r - array['name','icon','color','min','max','limit','target','low','negative','ties','quick','bonus','penalty']) <> '{}' then return false; end if;
  if jsonb_typeof(r->'name') <> 'string'
    or char_length(btrim(r->>'name')) not between 2 and 40 or (r->>'name') ~ '[[:cntrl:]<>]'
    or jsonb_typeof(r->'color') <> 'string' or (r->>'color') !~ '^#[0-9a-fA-F]{6}$'
    or not (r->>'icon' in ('🎲','🏆','🎯','🃏','♟️','🧩','⭐','7'))
    or jsonb_typeof(r->'icon') <> 'string' then return false; end if;
  foreach k in array array['low','negative','ties'] loop
    if jsonb_typeof(r->k) <> 'boolean' then return false; end if;
  end loop;
  foreach k in array array['min','max','limit','target','bonus','penalty'] loop
    if (r->k) = 'null' and k in ('min','max','limit','target') then continue; end if;
    if jsonb_typeof(r->k) <> 'number' then return false; end if;
    v := (r->>k)::numeric;
    if v <> trunc(v) or v < (case when k in ('bonus','penalty') then 0 else 1 end)
      or v > (case when k in ('min','max') then 500 else 999999999 end) then return false; end if;
  end loop;
  if (r->>'min')::numeric > (r->>'max')::numeric then return false; end if;
  if jsonb_typeof(r->'quick') <> 'array' then return false; end if;
  if jsonb_array_length(r->'quick') > 12 then return false; end if;
  for item in select value from jsonb_array_elements(r->'quick') loop
    if jsonb_typeof(item) <> 'number' then return false; end if;
    v := item::text::numeric;
    if v <> trunc(v) or abs(v) > 999999999 or (v < 0 and not (r->>'negative')::boolean) then return false; end if;
  end loop;
  return true;
end $$;

create function private.catalog_name(r jsonb) returns text
language sql immutable set search_path = '' as $$
  select lower(regexp_replace(btrim(r->>'name'), '[[:space:]]+', ' ', 'g'))
$$;

create table public.community_games (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null,
  author_id uuid not null default auth.uid(),
  rules jsonb not null check (private.game_rules_valid(rules)),
  name_key text generated always as (private.catalog_name(rules)) stored,
  status text not null default 'pending' check (status in ('pending','approved','rejected','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index community_one_pending on public.community_games(game_id) where status='pending';
create unique index community_one_approved on public.community_games(game_id) where status='approved';
create unique index community_public_names on public.community_games(name_key) where status='approved';
create index community_author_created on public.community_games(author_id, created_at desc);
alter table public.community_games enable row level security;
revoke all on public.community_games from public, anon, authenticated;
grant select on public.community_games to authenticated;

create function public.community_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select not coalesce((auth.jwt()->>'is_anonymous')::boolean,true) and
    exists(select 1 from private.catalog_admins where user_id=auth.uid())
$$;
create policy community_own_or_admin on public.community_games for select to authenticated
using (author_id = (select auth.uid()) or (select public.community_is_admin()));

create function public.community_list(p_after uuid default null)
returns table (game_id uuid,rules jsonb)
language sql stable security definer set search_path = '' as $$
  select g.game_id,g.rules from public.community_games g
  where g.status='approved' and (p_after is null or g.game_id>p_after)
  order by g.game_id limit 200
$$;

create function public.community_duplicate(p_rules jsonb,p_game uuid default null) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.catalog_name(p_rules) in ('flip seven','skull king') or exists (
    select 1 from public.community_games g where g.status='approved'
    and (p_game is null or g.game_id<>p_game) and (g.name_key=private.catalog_name(p_rules)
      or g.rules-'name'-'color'-'icon'=p_rules-'name'-'color'-'icon')
  )
$$;

create function public.community_submit(p_rules jsonb,p_game uuid default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); series uuid; result uuid;
begin
  if actor is null then raise exception 'Session requise'; end if;
  if not private.game_rules_valid(p_rules) then raise exception 'Règles invalides'; end if;
  if private.catalog_name(p_rules) in ('flip seven','skull king') then raise exception 'Nom réservé'; end if;
  perform pg_advisory_xact_lock(hashtextextended(actor::text,0));
  if (select count(*) from public.community_games where author_id=actor and created_at > now()-interval '1 day')>=5
    then raise exception 'Limite de cinq propositions par jour atteinte'; end if;
  series := coalesce(p_game,gen_random_uuid());
  perform pg_advisory_xact_lock(hashtextextended(series::text,1));
  if p_game is not null and not exists(select 1 from public.community_games where game_id=series and author_id=actor)
    then raise exception 'Jeu inaccessible'; end if;
  if exists(select 1 from public.community_games where game_id=series and status='pending')
    then raise exception 'Une proposition est déjà en attente'; end if;
  if exists(select 1 from public.community_games where author_id=actor and status in ('pending','approved') and rules=p_rules)
    then raise exception 'Cette configuration a déjà été proposée'; end if;
  insert into public.community_games(game_id,author_id,rules) values(series,actor,p_rules) returning id into result;
  return result;
end $$;

create function public.community_withdraw(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.community_games set status='archived',updated_at=now()
    where id=p_id and author_id=auth.uid() and status='pending';
  if not found then raise exception 'Proposition inaccessible'; end if;
end $$;

create function public.community_moderate(p_id uuid,p_status text,p_rules jsonb default null) returns void
language plpgsql security definer set search_path = '' as $$
declare current_row public.community_games%rowtype;
begin
  if not public.community_is_admin() then raise exception 'Accès réservé'; end if;
  select * into current_row from public.community_games where id=p_id;
  if not found then raise exception 'Proposition introuvable'; end if;
  perform pg_advisory_xact_lock(hashtextextended(current_row.game_id::text,1));
  select * into current_row from public.community_games where id=p_id for update;
  if not ((current_row.status='pending' and p_status in ('pending','approved','rejected','archived'))
    or (current_row.status='approved' and p_status='archived')) or p_status is null
    then raise exception 'Transition invalide'; end if;
  if p_rules is not null and (current_row.status<>'pending' or not private.game_rules_valid(p_rules)
    or private.catalog_name(p_rules) in ('flip seven','skull king'))
    then raise exception 'Règles invalides'; end if;
  if p_status='approved' then
    update public.community_games set status='archived',updated_at=now()
      where game_id=current_row.game_id and status='approved';
  end if;
  update public.community_games set status=p_status,rules=coalesce(p_rules,rules),updated_at=now() where id=p_id;
end $$;

revoke all on function public.community_is_admin(), public.community_list(uuid), public.community_duplicate(jsonb,uuid),
  public.community_submit(jsonb,uuid),public.community_withdraw(uuid),public.community_moderate(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.community_list(uuid),public.community_duplicate(jsonb,uuid) to anon,authenticated;
grant execute on function public.community_is_admin(),public.community_submit(jsonb,uuid),
  public.community_withdraw(uuid),public.community_moderate(uuid,text,jsonb) to authenticated;

commit;
