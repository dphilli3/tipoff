-- ============================================================
-- Tipoff — Demo Seed Data
-- Paste into: Supabase Dashboard → SQL Editor → Run
-- Safe to run multiple times (idempotent).
-- ============================================================

-- Fix service_role privileges (needed for admin scripts)
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines  in schema public to service_role;

-- ─── ORG ──────────────────────────────────────────────────────────────────
insert into organizations (name, slug, owner_user_id, stripe_charges_enabled, primary_color, subscription_tier, subscription_status)
values (
  'South Side Hoops',
  'south-side-hoops',
  'eeb6eddd-10ce-400a-923d-185381bc715a',
  false, '#ff4d2e', 'free', 'active'
)
on conflict (slug) do nothing;

-- ─── LEAGUE ───────────────────────────────────────────────────────────────
insert into leagues (
  organization_id, name, slug, league_type, format, stat_detail,
  game_length_minutes, quarter_count, season_start, season_end,
  registration_open, registration_fee_cents, platform_fee_tier,
  is_public, roster_public, prize_pool_cents, description
)
select o.id,
  'Men''s Spring League 2026', 'mens-spring-2026',
  'season', 'round_robin', 'standard', 40, 4,
  '2026-04-05', '2026-07-20',
  false, 0, 'standard', true, true, 0,
  'Chicago''s premier rec league. 8 teams, 10-week season, AI-powered game recaps.'å
from organizations o where o.slug = 'south-side-hoops'
on conflict do nothing;

-- ─── DIVISION ─────────────────────────────────────────────────────────────
insert into divisions (league_id, name, gender, max_roster_size)
select l.id, 'Men''s Open', 'M', 12
from leagues l where l.slug = 'mens-spring-2026'
on conflict do nothing;

-- ─── TEAMS ────────────────────────────────────────────────────────────────
do $$
declare v_div_id uuid;
begin
  select d.id into v_div_id
  from divisions d join leagues l on l.id = d.league_id
  where l.slug = 'mens-spring-2026' and d.name = 'Men''s Open';

  if (select count(*) from teams where division_id = v_div_id) = 0 then
    insert into teams (division_id, name, color_primary, wins, losses, draws, points_for, points_against)
    values
      (v_div_id, 'Bulls Elite',           '#ff4d2e', 7, 1, 0, 692, 601),
      (v_div_id, 'Lakefront Ballers',     '#3b82f6', 6, 2, 0, 654, 612),
      (v_div_id, 'South Loop Shooters',   '#22c55e', 5, 3, 0, 631, 619),
      (v_div_id, 'Wicker Park Warriors',  '#a855f7', 4, 4, 0, 598, 603),
      (v_div_id, 'Pilsen Playmakers',     '#f59e0b', 3, 5, 0, 577, 624),
      (v_div_id, 'Hyde Park Hoopers',     '#ec4899', 2, 6, 0, 553, 648),
      (v_div_id, 'Lincoln Park Legends',  '#14b8a6', 1, 7, 0, 531, 668),
      (v_div_id, 'Bridgeport Ballers',    '#6b7280', 0, 8, 0, 498, 689);
  end if;
end $$;

-- ─── PLAYERS + ROSTERS ────────────────────────────────────────────────────
do $$
declare
  v_div_id    uuid;
  -- team IDs
  t_bulls     uuid; t_lake   uuid; t_south  uuid; t_wick   uuid;
  t_pils      uuid; t_hyde   uuid; t_linc   uuid; t_bridge uuid;
  -- player IDs (bulls)
  p1 uuid; p2 uuid; p3 uuid; p4 uuid; p5 uuid;
  -- player IDs (lakefront)
  p6 uuid; p7 uuid; p8 uuid; p9 uuid; p10 uuid;
begin
  select d.id into v_div_id
  from divisions d join leagues l on l.id = d.league_id
  where l.slug = 'mens-spring-2026';

  select id into t_bulls   from teams where division_id = v_div_id and name = 'Bulls Elite';
  select id into t_lake    from teams where division_id = v_div_id and name = 'Lakefront Ballers';
  select id into t_south   from teams where division_id = v_div_id and name = 'South Loop Shooters';
  select id into t_wick    from teams where division_id = v_div_id and name = 'Wicker Park Warriors';
  select id into t_pils    from teams where division_id = v_div_id and name = 'Pilsen Playmakers';
  select id into t_hyde    from teams where division_id = v_div_id and name = 'Hyde Park Hoopers';
  select id into t_linc    from teams where division_id = v_div_id and name = 'Lincoln Park Legends';
  select id into t_bridge  from teams where division_id = v_div_id and name = 'Bridgeport Ballers';

  -- Skip if players already exist for this div
  if (select count(*) from team_members tm join teams t on t.id = tm.team_id where t.division_id = v_div_id) > 0 then
    return;
  end if;

  -- ── Bulls Elite ──────────────────────────────────────────────────────────
  insert into players (full_name, position) values ('Marcus Johnson', 'PG') returning id into p1;
  insert into players (full_name, position) values ('DeShawn Williams', 'SG') returning id into p2;
  insert into players (full_name, position) values ('Terrell Davis', 'SF') returning id into p3;
  insert into players (full_name, position) values ('Jamal Robinson', 'PF') returning id into p4;
  insert into players (full_name, position) values ('Chris Thompson', 'C') returning id into p5;
  insert into team_members (team_id, player_id, jersey_number, is_starter) values
    (t_bulls, p1, 1, true), (t_bulls, p2, 2, true),
    (t_bulls, p3, 3, true), (t_bulls, p4, 4, true), (t_bulls, p5, 5, true);

  -- ── Lakefront Ballers ────────────────────────────────────────────────────
  insert into players (full_name, position) values ('Antoine Lewis', 'PG') returning id into p6;
  insert into players (full_name, position) values ('Devon Carter', 'SG') returning id into p7;
  insert into players (full_name, position) values ('Brandon Moore', 'SF') returning id into p8;
  insert into players (full_name, position) values ('Kevin Jackson', 'PF') returning id into p9;
  insert into players (full_name, position) values ('Ray Mitchell', 'C') returning id into p10;
  insert into team_members (team_id, player_id, jersey_number, is_starter) values
    (t_lake, p6, 1, true), (t_lake, p7, 2, true),
    (t_lake, p8, 3, true), (t_lake, p9, 4, true), (t_lake, p10, 5, true);

  -- ── South Loop Shooters ──────────────────────────────────────────────────
  insert into players (full_name, position) values ('Isaiah Taylor', 'PG') returning id into p1;
  insert into players (full_name, position) values ('Michael Brown', 'SG') returning id into p2;
  insert into players (full_name, position) values ('Darius Smith', 'SF') returning id into p3;
  insert into players (full_name, position) values ('Andre Williams', 'PF') returning id into p4;
  insert into players (full_name, position) values ('Malik Davis', 'C') returning id into p5;
  insert into team_members (team_id, player_id, jersey_number, is_starter) values
    (t_south, p1, 10, true), (t_south, p2, 11, true),
    (t_south, p3, 12, true), (t_south, p4, 13, true), (t_south, p5, 14, true);

  -- ── Wicker Park Warriors ─────────────────────────────────────────────────
  insert into players (full_name, position) values ('Jordan Clark', 'PG') returning id into p1;
  insert into players (full_name, position) values ('Rasheed Moore', 'SG') returning id into p2;
  insert into players (full_name, position) values ('Tony Hughes', 'SF') returning id into p3;
  insert into players (full_name, position) values ('Victor Johnson', 'PF') returning id into p4;
  insert into players (full_name, position) values ('Omar Davis', 'C') returning id into p5;
  insert into team_members (team_id, player_id, jersey_number, is_starter) values
    (t_wick, p1, 20, true), (t_wick, p2, 21, true),
    (t_wick, p3, 22, true), (t_wick, p4, 23, true), (t_wick, p5, 24, true);

  -- ── Pilsen Playmakers ────────────────────────────────────────────────────
  insert into players (full_name, position) values ('Carlos Rivera', 'PG') returning id into p1;
  insert into players (full_name, position) values ('Eduardo Martinez', 'SG') returning id into p2;
  insert into players (full_name, position) values ('Miguel Santos', 'SF') returning id into p3;
  insert into players (full_name, position) values ('Jose Torres', 'PF') returning id into p4;
  insert into players (full_name, position) values ('Roberto Reyes', 'C') returning id into p5;
  insert into team_members (team_id, player_id, jersey_number, is_starter) values
    (t_pils, p1, 30, true), (t_pils, p2, 31, true),
    (t_pils, p3, 32, true), (t_pils, p4, 33, true), (t_pils, p5, 34, true);

  -- ── Hyde Park Hoopers ────────────────────────────────────────────────────
  insert into players (full_name, position) values ('Elijah Washington', 'PG') returning id into p1;
  insert into players (full_name, position) values ('Quincy Adams', 'SG') returning id into p2;
  insert into players (full_name, position) values ('Marcus Lee', 'SF') returning id into p3;
  insert into players (full_name, position) values ('Tyrone Jackson', 'PF') returning id into p4;
  insert into players (full_name, position) values ('Leonard Harris', 'C') returning id into p5;
  insert into team_members (team_id, player_id, jersey_number, is_starter) values
    (t_hyde, p1, 40, true), (t_hyde, p2, 41, true),
    (t_hyde, p3, 42, true), (t_hyde, p4, 43, true), (t_hyde, p5, 44, true);

  -- ── Lincoln Park Legends ─────────────────────────────────────────────────
  insert into players (full_name, position) values ('Patrick Sullivan', 'PG') returning id into p1;
  insert into players (full_name, position) values ('Ryan O''Brien', 'SG') returning id into p2;
  insert into players (full_name, position) values ('Sean Murphy', 'SF') returning id into p3;
  insert into players (full_name, position) values ('Kyle Anderson', 'PF') returning id into p4;
  insert into players (full_name, position) values ('Brett Wilson', 'C') returning id into p5;
  insert into team_members (team_id, player_id, jersey_number, is_starter) values
    (t_linc, p1, 50, true), (t_linc, p2, 51, true),
    (t_linc, p3, 52, true), (t_linc, p4, 53, true), (t_linc, p5, 54, true);

  -- ── Bridgeport Ballers ───────────────────────────────────────────────────
  insert into players (full_name, position) values ('Tommy Chen', 'PG') returning id into p1;
  insert into players (full_name, position) values ('Jamar Wilson', 'SG') returning id into p2;
  insert into players (full_name, position) values ('Deon Robinson', 'SF') returning id into p3;
  insert into players (full_name, position) values ('Marcus Hill', 'PF') returning id into p4;
  insert into players (full_name, position) values ('Calvin Brooks', 'C') returning id into p5;
  insert into team_members (team_id, player_id, jersey_number, is_starter) values
    (t_bridge, p1, 60, true), (t_bridge, p2, 61, true),
    (t_bridge, p3, 62, true), (t_bridge, p4, 63, true), (t_bridge, p5, 64, true);
end $$;

-- ─── GAMES (with quarter scores) ──────────────────────────────────────────
do $$
declare
  v_league_id uuid;
  t_bulls     uuid; t_lake   uuid; t_south  uuid; t_wick   uuid;
  t_pils      uuid; t_hyde   uuid; t_linc   uuid; t_bridge uuid;
begin
  select l.id into v_league_id from leagues l where l.slug = 'mens-spring-2026';
  select id into t_bulls   from teams where name = 'Bulls Elite'           limit 1;
  select id into t_lake    from teams where name = 'Lakefront Ballers'     limit 1;
  select id into t_south   from teams where name = 'South Loop Shooters'   limit 1;
  select id into t_wick    from teams where name = 'Wicker Park Warriors'  limit 1;
  select id into t_pils    from teams where name = 'Pilsen Playmakers'     limit 1;
  select id into t_hyde    from teams where name = 'Hyde Park Hoopers'     limit 1;
  select id into t_linc    from teams where name = 'Lincoln Park Legends'  limit 1;
  select id into t_bridge  from teams where name = 'Bridgeport Ballers'    limit 1;

  if (select count(*) from games g where g.league_id = v_league_id) = 0 then
    insert into games (
      league_id, home_team_id, away_team_id, scheduled_at,
      status, home_score, away_score, current_quarter, clock_seconds_remaining,
      home_q1, home_q2, home_q3, home_q4,
      away_q1, away_q2, away_q3, away_q4,
      scorekeeper_link_token
    ) values
      -- ── Finals ──────────────────────────────────────────────────────────
      -- Bulls 88 vs Lakefront 76
      (v_league_id, t_bulls, t_lake,  now()-interval '7 days'+time '19:00',
       'final', 88, 76, 4, 0,  22,24,20,22,  18,22,19,17,  gen_random_uuid()::text),
      -- South Loop 74 vs Pilsen 68
      (v_league_id, t_south, t_pils,  now()-interval '7 days'+time '21:00',
       'final', 74, 68, 4, 0,  18,20,17,19,  16,18,19,15,  gen_random_uuid()::text),
      -- Wicker 71 vs Hyde Park 65
      (v_league_id, t_wick,  t_hyde,  now()-interval '14 days'+time '19:00',
       'final', 71, 65, 4, 0,  18,19,17,17,  17,16,18,14,  gen_random_uuid()::text),
      -- Bulls 92 vs Wicker 80
      (v_league_id, t_bulls, t_wick,  now()-interval '14 days'+time '21:00',
       'final', 92, 80, 4, 0,  23,25,22,22,  20,21,19,20,  gen_random_uuid()::text),
      -- Lakefront 83 vs South Loop 79
      (v_league_id, t_lake,  t_south, now()-interval '21 days'+time '19:00',
       'final', 83, 79, 4, 0,  21,22,20,20,  20,21,19,19,  gen_random_uuid()::text),
      -- ── Upcoming ────────────────────────────────────────────────────────
      (v_league_id, t_bulls, t_south, now()+interval '3 days'+time '19:00',
       'scheduled', 0, 0, 1, null,  0,0,0,0, 0,0,0,0,  gen_random_uuid()::text),
      (v_league_id, t_lake,  t_pils,  now()+interval '3 days'+time '21:00',
       'scheduled', 0, 0, 1, null,  0,0,0,0, 0,0,0,0,  gen_random_uuid()::text),
      (v_league_id, t_wick,  t_hyde,  now()+interval '7 days'+time '19:00',
       'scheduled', 0, 0, 1, null,  0,0,0,0, 0,0,0,0,  gen_random_uuid()::text),
      (v_league_id, t_linc,  t_bridge,now()+interval '7 days'+time '21:00',
       'scheduled', 0, 0, 1, null,  0,0,0,0, 0,0,0,0,  gen_random_uuid()::text),
      (v_league_id, t_hyde,  t_bulls, now()+interval '10 days'+time '19:00',
       'scheduled', 0, 0, 1, null,  0,0,0,0, 0,0,0,0,  gen_random_uuid()::text);
  end if;
end $$;

-- ─── LIVE GAME (in_progress — Wicker Park vs Pilsen, tied in Q3) ──────────
do $$
declare
  v_league_id uuid;
  t_wick      uuid;
  t_pils      uuid;
begin
  select l.id into v_league_id from leagues l where l.slug = 'mens-spring-2026';
  select id into t_wick from teams where name = 'Wicker Park Warriors' limit 1;
  select id into t_pils from teams where name = 'Pilsen Playmakers'    limit 1;

  -- Only insert if no live game already exists
  if (select count(*) from games g
      where g.league_id = v_league_id and g.status = 'in_progress') = 0 then
    insert into games (
      league_id, home_team_id, away_team_id, scheduled_at,
      status, home_score, away_score, current_quarter, clock_seconds_remaining,
      home_q1, home_q2, home_q3, home_q4,
      away_q1, away_q2, away_q3, away_q4,
      scorekeeper_link_token
    ) values (
      -- Game started ~40 min ago, currently tied 53–53 midway through Q3
      v_league_id, t_wick, t_pils, now() - interval '40 minutes',
      'in_progress', 53, 53, 3, 486,
      22, 19, 12, 0,
      18, 21, 14, 0,
      gen_random_uuid()::text
    );
  end if;
end $$;

-- ─── GAME EVENTS (Box score for Game 1: Bulls 88, Lakefront 76) ───────────
-- Helper: insert N events of each type for one player in one game.
create or replace procedure _seed_player_events(
  g uuid, tm uuid, pl uuid,
  m2 int, m3 int, mft int,
  roff int, rdef int, ast int, stl int
) language plpgsql as $$
declare q int; i int;
begin
  for i in 1..m2   loop q:=1+(i%4); insert into game_events(game_id,team_id,player_id,event_type,quarter,metadata) values(g,tm,pl,'made_2',q,'{}');      end loop;
  for i in 1..m3   loop q:=1+(i%4); insert into game_events(game_id,team_id,player_id,event_type,quarter,metadata) values(g,tm,pl,'made_3',q,'{}');      end loop;
  for i in 1..mft  loop q:=1+(i%4); insert into game_events(game_id,team_id,player_id,event_type,quarter,metadata) values(g,tm,pl,'made_ft',q,'{}');     end loop;
  for i in 1..roff loop q:=1+(i%4); insert into game_events(game_id,team_id,player_id,event_type,quarter,metadata) values(g,tm,pl,'rebound_off',q,'{}'); end loop;
  for i in 1..rdef loop q:=1+(i%4); insert into game_events(game_id,team_id,player_id,event_type,quarter,metadata) values(g,tm,pl,'rebound_def',q,'{}'); end loop;
  for i in 1..ast  loop q:=1+(i%4); insert into game_events(game_id,team_id,player_id,event_type,quarter,metadata) values(g,tm,pl,'assist',q,'{}');      end loop;
  for i in 1..stl  loop q:=1+(i%4); insert into game_events(game_id,team_id,player_id,event_type,quarter,metadata) values(g,tm,pl,'steal',q,'{}');       end loop;
end;
$$;

do $$
declare
  v_game_id  uuid;
  t_bulls    uuid; t_lake     uuid;
  p_marcus   uuid; p_deshaw   uuid; p_terrell uuid; p_jamal  uuid; p_chris   uuid;
  p_antoine  uuid; p_devon    uuid; p_brandon uuid; p_kevin  uuid; p_ray     uuid;
begin
  -- Find game 1 (Bulls vs Lakefront, the most recent finals game)
  select id into t_bulls from teams where name = 'Bulls Elite' limit 1;
  select id into t_lake  from teams where name = 'Lakefront Ballers' limit 1;

  select g.id into v_game_id
  from games g
  where g.home_team_id = t_bulls and g.away_team_id = t_lake and g.status = 'final'
  limit 1;

  if v_game_id is null then return; end if;

  -- Skip if events already exist
  if (select count(*) from game_events where game_id = v_game_id) > 0 then return; end if;

  -- Find Bulls players
  select p.id into p_marcus  from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_bulls and p.full_name = 'Marcus Johnson' limit 1;
  select p.id into p_deshaw  from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_bulls and p.full_name = 'DeShawn Williams' limit 1;
  select p.id into p_terrell from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_bulls and p.full_name = 'Terrell Davis' limit 1;
  select p.id into p_jamal   from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_bulls and p.full_name = 'Jamal Robinson' limit 1;
  select p.id into p_chris   from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_bulls and p.full_name = 'Chris Thompson' limit 1;

  -- Find Lakefront players
  select p.id into p_antoine from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_lake and p.full_name = 'Antoine Lewis' limit 1;
  select p.id into p_devon   from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_lake and p.full_name = 'Devon Carter' limit 1;
  select p.id into p_brandon from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_lake and p.full_name = 'Brandon Moore' limit 1;
  select p.id into p_kevin   from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_lake and p.full_name = 'Kevin Jackson' limit 1;
  select p.id into p_ray     from players p join team_members tm on tm.player_id = p.id where tm.team_id = t_lake and p.full_name = 'Ray Mitchell' limit 1;

  -- ── Bulls Elite box score (88 pts) ──────────────────────────────────────
  -- Marcus Johnson:  7×2 + 4×3 + 2×ft = 28pts | 2 reb_off, 4 def | 5 ast | 2 stl
  call _seed_player_events(v_game_id, t_bulls, p_marcus,  7, 4, 2,  2, 4, 5, 2);
  -- DeShawn Williams: 5×2 + 3×3 + 3×ft = 22pts | 1 off, 3 def | 3 ast | 1 stl
  call _seed_player_events(v_game_id, t_bulls, p_deshaw,  5, 3, 3,  1, 3, 3, 1);
  -- Terrell Davis:    7×2 + 1×3 + 1×ft = 18pts | 3 off, 5 def | 2 ast | 0 stl
  call _seed_player_events(v_game_id, t_bulls, p_terrell, 7, 1, 1,  3, 5, 2, 0);
  -- Jamal Robinson:   4×2 + 0×3 + 4×ft = 12pts | 2 off, 3 def | 1 ast | 1 stl
  call _seed_player_events(v_game_id, t_bulls, p_jamal,   4, 0, 4,  2, 3, 1, 1);
  -- Chris Thompson:   2×2 + 0×3 + 4×ft =  8pts | 1 off, 2 def | 4 ast | 0 stl
  call _seed_player_events(v_game_id, t_bulls, p_chris,   2, 0, 4,  1, 2, 4, 0);

  -- ── Lakefront Ballers box score (76 pts) ────────────────────────────────
  -- Antoine Lewis:   6×2 + 3×3 + 3×ft = 24pts | 1 off, 4 def | 4 ast | 2 stl
  call _seed_player_events(v_game_id, t_lake, p_antoine, 6, 3, 3,  1, 4, 4, 2);
  -- Devon Carter:    7×2 + 2×3 + 0×ft = 20pts | 3 off, 4 def | 2 ast | 1 stl
  call _seed_player_events(v_game_id, t_lake, p_devon,   7, 2, 0,  3, 4, 2, 1);
  -- Brandon Moore:   6×2 + 1×3 + 1×ft = 16pts | 1 off, 3 def | 3 ast | 1 stl
  call _seed_player_events(v_game_id, t_lake, p_brandon, 6, 1, 1,  1, 3, 3, 1);
  -- Kevin Jackson:   3×2 + 0×3 + 4×ft = 10pts | 2 off, 1 def | 1 ast | 0 stl
  call _seed_player_events(v_game_id, t_lake, p_kevin,   3, 0, 4,  2, 1, 1, 0);
  -- Ray Mitchell:    3×2 + 0×3 + 0×ft =  6pts | 1 off, 1 def | 2 ast | 1 stl
  call _seed_player_events(v_game_id, t_lake, p_ray,     3, 0, 0,  1, 1, 2, 1);
end $$;

-- ─── GAME RECAP ───────────────────────────────────────────────────────────
do $$
declare
  v_game_id uuid;
  t_bulls   uuid;
  t_lake    uuid;
begin
  select id into t_bulls from teams where name = 'Bulls Elite'       limit 1;
  select id into t_lake  from teams where name = 'Lakefront Ballers' limit 1;

  select g.id into v_game_id
  from games g
  where g.home_team_id = t_bulls and g.away_team_id = t_lake and g.status = 'final'
  limit 1;

  if v_game_id is null then return; end if;
  if (select count(*) from game_recaps where game_id = v_game_id) > 0 then return; end if;

  insert into game_recaps (
    game_id, headline, subhead, body,
    model_used, tokens_used, published
  ) values (
    v_game_id,
    'JOHNSON ERUPTS FOR 28 AS BULLS ELITE HOLD OFF LAKEFRONT IN SOUTH SIDE SHOWDOWN',
    'A 12-point second quarter run broke the game open — Lakefront never fully recovered.',
    'Marcus Johnson was the story from the opening tip, draining back-to-back threes in the first quarter to stake Bulls Elite to an early lead they never surrendered. Johnson finished with 28 points on 11-of-15 shooting, adding 6 rebounds and 5 assists in what may be his best performance of the spring. The Lakefront Ballers kept it close through three quarters, with Antoine Lewis answering every Bulls run — Lewis finished with 24 points of his own — but a 12-2 Bulls run to start the fourth put the game out of reach. DeShawn Williams chipped in 22 points off the bench, and Terrell Davis was a force on the glass with 8 rebounds. Bulls Elite improve to 7-1 and hold a comfortable lead atop the Men''s Open standings. Lakefront falls to 6-2 and will look to regroup next week against Pilsen.',
    'claude-sonnet-4-6',
    1842,
    true
  );
end $$;

-- Clean up the temporary helper procedure
drop procedure if exists _seed_player_events(uuid,uuid,uuid,int,int,int,int,int,int,int);

-- Rebuild career stats so player profiles show averages
refresh materialized view player_career_stats;

-- ─── Verify ───────────────────────────────────────────────────────────────
select 'org'      as entity, count(*) from organizations where slug = 'south-side-hoops'
union all
select 'league',   count(*) from leagues    where slug = 'mens-spring-2026'
union all
select 'teams',    count(*) from teams t join divisions d on d.id = t.division_id join leagues l on l.id = d.league_id where l.slug = 'mens-spring-2026'
union all
select 'players',  count(*) from players p join team_members tm on tm.player_id = p.id join teams t on t.id = tm.team_id join divisions d on d.id = t.division_id join leagues l on l.id = d.league_id where l.slug = 'mens-spring-2026'
union all
select 'games',    count(*) from games g join leagues l on l.id = g.league_id where l.slug = 'mens-spring-2026'
union all
select 'events',   count(*) from game_events ge join games g on g.id = ge.game_id join leagues l on l.id = g.league_id where l.slug = 'mens-spring-2026';
