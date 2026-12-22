-- Online play, milestone 1: accounts and a lobby (docs/ONLINE_PLAY.md).
--
-- Clients only read, and only what row-level security lets them: their own
-- profile, and the games they sit in with the names of the people at them.
-- Every change goes through the security-definer functions below, which check
-- who is asking (auth.uid()) and what state the game is in. Invite-only: a game
-- is joined by its code; nobody can list games they aren't in.
--
-- Tested in src/__tests__/online-db.test.js (PGlite, signed in as each player).

/* ── Tables ─────────────────────────────────────────────────────────────── */

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
    check (char_length(display_name) between 1 and 24 and display_name = btrim(display_name)),
  turn_emails boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  host_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'lobby' check (status in ('lobby', 'playing', 'finished')),
  seats_max smallint not null check (seats_max between 2 and 8),
  -- House rules, as the engine's HouseRules; checked by the engine when the game starts
  rules jsonb not null default '{}'::jsonb
    check (jsonb_typeof(rules) = 'object' and pg_column_size(rules) < 2048),
  created_at timestamptz not null default now(),
  -- Touched whenever its seats change, so players watching the game hear of it (Realtime can't filter deletes)
  updated_at timestamptz not null default now()
);

create table public.seats (
  game_id uuid not null references public.games (id) on delete cascade,
  seat smallint not null check (seat between 0 and 7),
  player_id uuid references public.profiles (id) on delete cascade,
  bot text check (bot in ('novice', 'solid')),
  joined_at timestamptz not null default now(),
  primary key (game_id, seat),
  unique (game_id, player_id),
  -- A seat is a player or a bot, never both
  check ((player_id is null) <> (bot is null))
);

create index seats_player_idx on public.seats (player_id);

create function public.touch_game() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.games set updated_at = now() where id = coalesce(new.game_id, old.game_id);
  return null;
end
$$;

create trigger seats_touch_game after insert or update or delete on public.seats
  for each row execute function public.touch_game();

/* ── Who can see what ───────────────────────────────────────────────────── */

-- Security definer, so the policies below can ask without recursing into them
create function public.is_member(p_game uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.seats s where s.game_id = p_game and s.player_id = auth.uid()
  )
$$;

create function public.shares_game(p_player uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1
    from public.seats mine
    join public.seats theirs on theirs.game_id = mine.game_id
    where mine.player_id = auth.uid() and theirs.player_id = p_player
  )
$$;

alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.seats enable row level security;

create policy "own profile, and the names of people at your games" on public.profiles
  for select to authenticated using (id = auth.uid() or public.shares_game(id));

create policy "games you sit in" on public.games
  for select to authenticated using (public.is_member(id));

create policy "seats at games you sit in" on public.seats
  for select to authenticated using (public.is_member(game_id));

-- Read-only for clients; nothing at all for signed-out visitors
revoke all on public.profiles, public.games, public.seats from anon, authenticated;
grant select on public.profiles, public.games, public.seats to authenticated;

/* ── Changes, through functions only ────────────────────────────────────── */

create function public.require_user() returns uuid
language plpgsql stable security definer set search_path = ''
as $$
declare uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  return uid;
end
$$;

-- Your display name (and whether you get turn emails), set at sign-up and changed any time
create function public.set_profile(p_display_name text, p_turn_emails boolean default true)
returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := public.require_user();
  row public.profiles;
begin
  insert into public.profiles (id, display_name, turn_emails)
  values (uid, btrim(p_display_name), p_turn_emails)
  on conflict (id) do update
    set display_name = excluded.display_name, turn_emails = excluded.turn_emails
  returning * into row;
  return row;
end
$$;

-- The lowest seat number free at a game
create function public.free_seat(p_game uuid) returns smallint
language sql stable security definer set search_path = ''
as $$
  select min(n)::smallint from generate_series(0, 7) n
  where n not in (select s.seat from public.seats s where s.game_id = p_game)
$$;

-- A game in its lobby, locked for the change; only its host may pass p_host_only
create function public.lobby_game(p_game uuid, p_host_only boolean) returns public.games
language plpgsql security definer set search_path = ''
as $$
declare g public.games;
begin
  select * into g from public.games where id = p_game for update;
  if g.id is null or not public.is_member(p_game) then
    raise exception 'No such game' using errcode = 'P0002';
  end if;
  if g.status <> 'lobby' then
    raise exception 'That game has already started' using errcode = '55000';
  end if;
  if p_host_only and g.host_id <> auth.uid() then
    raise exception 'Only the host can do that' using errcode = '42501';
  end if;
  return g;
end
$$;

-- Start a game in its lobby, with you in the first seat. At most 10 open lobbies each.
create function public.create_game(p_seats_max int, p_rules jsonb default '{}'::jsonb)
returns public.games
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := public.require_user();
  g public.games;
  code text;
begin
  if not exists (select 1 from public.profiles where id = uid) then
    raise exception 'Pick a display name first' using errcode = '42501';
  end if;
  if (select count(*) from public.games where host_id = uid and status = 'lobby') >= 10 then
    raise exception 'You have 10 games waiting to start: start or cancel one first' using errcode = '54000';
  end if;
  loop
    -- 8 characters from a secure random UUID, without the easily confused 0/O and 1/I
    code := translate(upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)), '01', 'XY');
    exit when not exists (select 1 from public.games where invite_code = code);
  end loop;
  insert into public.games (invite_code, host_id, seats_max, rules)
  values (code, uid, p_seats_max, coalesce(p_rules, '{}'::jsonb))
  returning * into g;
  insert into public.seats (game_id, seat, player_id) values (g.id, 0, uid);
  return g;
end
$$;

-- What an invite link shows before you join: the host, and how full the table is
create function public.game_preview(p_code text)
returns table (game_id uuid, host_name text, status text, seats_taken int, seats_max int)
language sql stable security definer set search_path = ''
as $$
  select g.id, p.display_name, g.status,
    (select count(*)::int from public.seats s where s.game_id = g.id), g.seats_max::int
  from public.games g join public.profiles p on p.id = g.host_id
  where g.invite_code = upper(btrim(p_code)) and auth.uid() is not null
$$;

-- Take a seat by invite code (joining a game you're already in is a no-op)
create function public.join_game(p_code text) returns public.games
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := public.require_user();
  g public.games;
begin
  if not exists (select 1 from public.profiles where id = uid) then
    raise exception 'Pick a display name first' using errcode = '42501';
  end if;
  select * into g from public.games where invite_code = upper(btrim(p_code)) for update;
  if g.id is null then
    raise exception 'No game has that invite code' using errcode = 'P0002';
  end if;
  if public.is_member(g.id) then
    return g;
  end if;
  if g.status <> 'lobby' then
    raise exception 'That game has already started' using errcode = '55000';
  end if;
  if (select count(*) from public.seats where game_id = g.id) >= g.seats_max then
    raise exception 'That table is full' using errcode = '54000';
  end if;
  insert into public.seats (game_id, seat, player_id) values (g.id, public.free_seat(g.id), uid);
  return g;
end
$$;

-- The host fills an empty seat with a bot
create function public.add_bot(p_game uuid, p_bot text default 'solid') returns public.seats
language plpgsql security definer set search_path = ''
as $$
declare
  g public.games := public.lobby_game(p_game, true);
  s public.seats;
begin
  if (select count(*) from public.seats where game_id = g.id) >= g.seats_max then
    raise exception 'That table is full' using errcode = '54000';
  end if;
  insert into public.seats (game_id, seat, bot) values (g.id, public.free_seat(g.id), p_bot)
  returning * into s;
  return s;
end
$$;

-- The host empties a seat (a bot, or a player); the host's own seat stays
create function public.remove_seat(p_game uuid, p_seat int) returns void
language plpgsql security definer set search_path = ''
as $$
declare g public.games := public.lobby_game(p_game, true);
begin
  delete from public.seats where game_id = g.id and seat = p_seat and player_id is distinct from g.host_id;
end
$$;

-- Leave a game before it starts; the host cancels it instead
create function public.leave_game(p_game uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare g public.games := public.lobby_game(p_game, false);
begin
  if g.host_id = auth.uid() then
    raise exception 'The host cancels the game instead of leaving' using errcode = '42501';
  end if;
  delete from public.seats where game_id = g.id and player_id = auth.uid();
end
$$;

-- The host calls off a game that hasn't started
create function public.cancel_game(p_game uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare g public.games := public.lobby_game(p_game, true);
begin
  delete from public.games where id = g.id;
end
$$;

-- The house rules or table size, while the game waits to start
create function public.update_game(p_game uuid, p_seats_max int, p_rules jsonb) returns public.games
language plpgsql security definer set search_path = ''
as $$
declare g public.games := public.lobby_game(p_game, true);
begin
  if p_seats_max < (select count(*) from public.seats where game_id = g.id) then
    raise exception 'More people are seated than that' using errcode = '54000';
  end if;
  update public.games set seats_max = p_seats_max, rules = coalesce(p_rules, rules), updated_at = now()
  where id = g.id returning * into g;
  return g;
end
$$;

-- Keeps a free project awake: a daily scheduled call (netlify/functions/keep-awake.mjs)
create function public.ping() returns int
language sql stable set search_path = ''
as $$ select 1 $$;

-- Functions run for signed-in players only, except ping
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function
  public.set_profile(text, boolean),
  public.create_game(int, jsonb),
  public.game_preview(text),
  public.join_game(text),
  public.add_bot(uuid, text),
  public.remove_seat(uuid, int),
  public.leave_game(uuid),
  public.cancel_game(uuid),
  public.update_game(uuid, int, jsonb)
to authenticated;
grant execute on function public.ping() to anon, authenticated;
-- The policies call these as the signed-in player
grant execute on function public.is_member(uuid), public.shares_game(uuid) to authenticated;

-- Live lobby updates: players watch their game's row (Realtime applies the policies above)
alter publication supabase_realtime add table public.games;
