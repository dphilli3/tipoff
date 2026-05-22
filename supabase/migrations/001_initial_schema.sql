-- ============================================================
-- Tipoff — Full Database Schema
-- 001_initial_schema.sql
-- ============================================================

create extension if not exists "uuid-ossp";
create extension if not exists "pg_trgm";

-- ─── ORGANIZATIONS ────────────────────────────────────────────────────────

create table organizations (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  slug                  text unique not null,
  owner_user_id         uuid references auth.users(id) not null,
  stripe_account_id     text,
  stripe_charges_enabled boolean default false,
  logo_url              text,
  primary_color         text default '#ff4d2e',
  subscription_tier     text default 'free'
    check (subscription_tier in ('free', 'pro')),
  subscription_status   text default 'active'
    check (subscription_status in ('active', 'cancelled', 'past_due')),
  created_at            timestamptz default now(),
  updated_at            timestamptz default now()
);

-- ─── LEAGUES ──────────────────────────────────────────────────────────────

create table leagues (
  id                    uuid primary key default gen_random_uuid(),
  organization_id       uuid references organizations(id) on delete cascade not null,
  name                  text not null,
  slug                  text not null,
  league_type           text default 'season'
    check (league_type in ('season', 'tournament')),
  format                text default 'round_robin'
    check (format in ('round_robin', 'single_elim', 'double_elim', 'pool_play', 'pool_to_bracket')),
  stat_detail           text default 'standard'
    check (stat_detail in ('lite', 'standard', 'full')),
  game_length_minutes   int default 40,
  quarter_count         int default 4,
  season_start          date,
  season_end            date,
  registration_open     boolean default false,
  registration_fee_cents int default 0,
  platform_fee_tier     text default 'standard'
    check (platform_fee_tier in ('community', 'standard', 'premium')),
  is_public             boolean default true,
  roster_public         boolean default true,
  cover_image_url       text,
  prize_pool_cents      int default 0,
  description           text,
  rules_url             text,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now(),
  unique(organization_id, slug)
);
create index idx_leagues_org    on leagues(organization_id);
create index idx_leagues_slug   on leagues(slug);
create index idx_leagues_type   on leagues(league_type);

-- ─── DIVISIONS ────────────────────────────────────────────────────────────
-- Optional groupings within a league (Men's Open, Women's, U-18, etc.)
-- Simple leagues have one auto-created "Default" division.

create table divisions (
  id              uuid primary key default gen_random_uuid(),
  league_id       uuid references leagues(id) on delete cascade not null,
  name            text not null,
  age_group       text,
  gender          text,
  max_roster_size int default 15,
  created_at      timestamptz default now()
);
create index idx_divisions_league on divisions(league_id);

-- ─── TEAMS ────────────────────────────────────────────────────────────────

create table teams (
  id              uuid primary key default gen_random_uuid(),
  division_id     uuid references divisions(id) on delete cascade not null,
  name            text not null,
  short_name      text,
  logo_url        text,
  color_primary   text default '#fbbf24',
  manager_user_id uuid references auth.users(id) on delete set null,
  seed            int,
  wins            int default 0,
  losses          int default 0,
  draws           int default 0,
  points_for      int default 0,
  points_against  int default 0,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);
create index idx_teams_division on teams(division_id);
create index idx_teams_manager  on teams(manager_user_id);

-- ─── MEMBERSHIPS ──────────────────────────────────────────────────────────
-- Unified roles table: director → org, manager → team, scorekeeper → league, player → team

create table memberships (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users(id) not null,
  organization_id uuid references organizations(id) on delete cascade,
  league_id       uuid references leagues(id) on delete cascade,
  team_id         uuid references teams(id) on delete cascade,
  role            text not null
    check (role in ('director', 'team_manager', 'scorekeeper', 'player')),
  created_at      timestamptz default now(),
  check (
    (role = 'director'      and organization_id is not null) or
    (role = 'team_manager'  and team_id is not null) or
    (role = 'scorekeeper'   and league_id is not null) or
    (role = 'player'        and team_id is not null)
  )
);
create index idx_memberships_user     on memberships(user_id);
create index idx_memberships_org      on memberships(organization_id);
create index idx_memberships_league   on memberships(league_id);
create index idx_memberships_team     on memberships(team_id);

-- ─── PLAYERS ──────────────────────────────────────────────────────────────
-- Independent career entities — persist across leagues and teams.

create table players (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  full_name     text not null,
  display_name  text,           -- nickname / shortened name shown in UI
  date_of_birth date,
  height_inches int,
  position      text,
  bio           text,
  avatar_url    text,
  created_at    timestamptz default now()
);
create index idx_players_user on players(user_id);

-- ─── TEAM MEMBERS ─────────────────────────────────────────────────────────
-- Junction: player ↔ team, with roster metadata.

create table team_members (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid references teams(id) on delete cascade not null,
  player_id     uuid references players(id) on delete cascade not null,
  jersey_number int,
  is_starter    boolean default false,
  joined_at     timestamptz default now(),
  left_at       timestamptz,
  unique(team_id, player_id),
  unique(team_id, jersey_number)
);
create index idx_team_members_team   on team_members(team_id);
create index idx_team_members_player on team_members(player_id);

-- ─── VENUES ───────────────────────────────────────────────────────────────

create table venues (
  id              uuid primary key default gen_random_uuid(),
  organization_id uuid references organizations(id) on delete cascade not null,
  name            text not null,
  address         text,
  courts          text[] default array['Court 1'],
  created_at      timestamptz default now()
);
create index idx_venues_org on venues(organization_id);

-- ─── GAMES ────────────────────────────────────────────────────────────────

create table games (
  id                        uuid primary key default gen_random_uuid(),
  league_id                 uuid references leagues(id) on delete cascade not null,
  home_team_id              uuid references teams(id) on delete set null,
  away_team_id              uuid references teams(id) on delete set null,
  venue_id                  uuid references venues(id) on delete set null,
  court                     text,
  scheduled_at              timestamptz not null,
  status                    text default 'scheduled'
    check (status in ('scheduled', 'in_progress', 'final', 'forfeited', 'cancelled')),
  home_score                int default 0,
  away_score                int default 0,
  -- Live clock (for scorekeeper UI)
  current_quarter           int default 0,
  clock_seconds_remaining   int,
  -- Quarter-by-quarter scores
  home_q1 int default 0, home_q2 int default 0,
  home_q3 int default 0, home_q4 int default 0,
  away_q1 int default 0, away_q2 int default 0,
  away_q3 int default 0, away_q4 int default 0,
  home_ot int,           away_ot int,
  -- Scorekeeper handoff
  scorekeeper_user_id       uuid references auth.users(id) on delete set null,
  scorekeeper_link_token    text unique default gen_random_uuid()::text,
  scorekeeper_started_at    timestamptz,
  -- Tournament bracket
  tournament_round          text,
  bracket_position          int,
  feeds_into_game_id        uuid references games(id) on delete set null,
  feeds_into_slot           text check (feeds_into_slot in ('home', 'away')),
  created_at                timestamptz default now(),
  updated_at                timestamptz default now(),
  check (home_team_id != away_team_id)
);
create index idx_games_league         on games(league_id, scheduled_at);
create index idx_games_status         on games(status);
create index idx_games_scorekeeper    on games(scorekeeper_link_token);
create index idx_games_home_team      on games(home_team_id);
create index idx_games_away_team      on games(away_team_id);

-- ─── GAME EVENTS (Event-sourced stats) ────────────────────────────────────
-- Every stat is one row. Undo = delete last row. Box score = aggregate.

create table game_events (
  id                    uuid primary key default gen_random_uuid(),
  game_id               uuid references games(id) on delete cascade not null,
  team_id               uuid references teams(id) on delete cascade,
  player_id             uuid references players(id) on delete set null,
  event_type            text not null check (event_type in (
    'made_2', 'made_3', 'made_ft',
    'missed_2', 'missed_3', 'missed_ft',
    'assist', 'rebound_off', 'rebound_def',
    'steal', 'block', 'turnover',
    'foul_personal', 'foul_technical', 'foul_flagrant',
    'substitution_in', 'substitution_out',
    'timeout', 'quarter_start', 'quarter_end', 'jump_ball'
  )),
  quarter               int not null check (quarter between 1 and 5),
  clock_seconds         int,
  assisted_by_player_id uuid references players(id) on delete set null,
  metadata              jsonb default '{}',
  entered_at            timestamptz default now(),
  entered_by_user_id    uuid references auth.users(id) on delete set null
);
create index idx_events_game    on game_events(game_id, entered_at);
create index idx_events_player  on game_events(player_id);
create index idx_events_team    on game_events(team_id);

-- ─── REGISTRATIONS ────────────────────────────────────────────────────────

create table registrations (
  id                          uuid primary key default gen_random_uuid(),
  league_id                   uuid references leagues(id) on delete cascade not null,
  player_id                   uuid references players(id) on delete set null,
  team_id                     uuid references teams(id) on delete set null,
  user_id                     uuid references auth.users(id) on delete set null,
  amount_cents                int not null,
  platform_fee_cents          int not null default 0,
  stripe_payment_intent_id    text unique,
  stripe_checkout_session_id  text unique,
  status                      text default 'pending'
    check (status in ('pending', 'paid', 'refunded', 'failed')),
  paid_at                     timestamptz,
  created_at                  timestamptz default now()
);
create index idx_registrations_league on registrations(league_id);
create index idx_registrations_user   on registrations(user_id);

-- ─── AI CONTENT ───────────────────────────────────────────────────────────

create table game_recaps (
  id                  uuid primary key default gen_random_uuid(),
  game_id             uuid references games(id) on delete cascade unique,
  headline            text,
  subhead             text,
  body                text,
  star_player_id      uuid references players(id) on delete set null,
  model_used          text default 'claude-sonnet-4-6',
  tokens_used         int default 0,
  generated_at        timestamptz default now(),
  published           boolean default false,
  edited_by_user_id   uuid references auth.users(id) on delete set null
);

create table scorebook_uploads (
  id                  uuid primary key default gen_random_uuid(),
  game_id             uuid references games(id) on delete cascade not null,
  uploaded_by_user_id uuid references auth.users(id) on delete set null,
  image_url           text not null,
  status              text default 'processing'
    check (status in ('processing', 'review', 'confirmed', 'failed')),
  extracted_data      jsonb,
  confidence_score    float,
  flagged_fields      text[],
  created_at          timestamptz default now(),
  confirmed_at        timestamptz
);

-- ─── NOTIFICATIONS ────────────────────────────────────────────────────────

create table notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  league_id   uuid references leagues(id) on delete cascade,
  type        text not null check (type in ('email', 'sms', 'push')),
  subject     text,
  body        text not null,
  recipient   text not null,
  status      text default 'pending'
    check (status in ('pending', 'sent', 'failed')),
  sent_at     timestamptz,
  created_at  timestamptz default now()
);
create index idx_notifications_status on notifications(status, created_at);

-- ─── WAITLIST ─────────────────────────────────────────────────────────────

create table waitlist (
  id          uuid primary key default gen_random_uuid(),
  email       text unique not null,
  source      text default 'landing_page',
  created_at  timestamptz default now()
);

-- ─── TRIGGERS ─────────────────────────────────────────────────────────────

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_organizations_updated_at
  before update on organizations for each row execute function update_updated_at();
create trigger trg_leagues_updated_at
  before update on leagues for each row execute function update_updated_at();
create trigger trg_teams_updated_at
  before update on teams for each row execute function update_updated_at();
create trigger trg_games_updated_at
  before update on games for each row execute function update_updated_at();

-- Sync denormalized scores from events
create or replace function sync_game_scores()
returns trigger as $$
declare v_game_id uuid;
begin
  v_game_id = coalesce(new.game_id, old.game_id);
  update games g set
    home_score = coalesce((select
      sum(case when e.event_type='made_2' then 2
               when e.event_type='made_3' then 3
               when e.event_type='made_ft' then 1 else 0 end)
      from game_events e where e.game_id=v_game_id and e.team_id=g.home_team_id), 0),
    away_score = coalesce((select
      sum(case when e.event_type='made_2' then 2
               when e.event_type='made_3' then 3
               when e.event_type='made_ft' then 1 else 0 end)
      from game_events e where e.game_id=v_game_id and e.team_id=g.away_team_id), 0),
    home_q1 = coalesce((select sum(case when e.event_type='made_2' then 2 when e.event_type='made_3' then 3 when e.event_type='made_ft' then 1 else 0 end) from game_events e where e.game_id=v_game_id and e.team_id=g.home_team_id and e.quarter=1), 0),
    home_q2 = coalesce((select sum(case when e.event_type='made_2' then 2 when e.event_type='made_3' then 3 when e.event_type='made_ft' then 1 else 0 end) from game_events e where e.game_id=v_game_id and e.team_id=g.home_team_id and e.quarter=2), 0),
    home_q3 = coalesce((select sum(case when e.event_type='made_2' then 2 when e.event_type='made_3' then 3 when e.event_type='made_ft' then 1 else 0 end) from game_events e where e.game_id=v_game_id and e.team_id=g.home_team_id and e.quarter=3), 0),
    home_q4 = coalesce((select sum(case when e.event_type='made_2' then 2 when e.event_type='made_3' then 3 when e.event_type='made_ft' then 1 else 0 end) from game_events e where e.game_id=v_game_id and e.team_id=g.home_team_id and e.quarter=4), 0),
    away_q1 = coalesce((select sum(case when e.event_type='made_2' then 2 when e.event_type='made_3' then 3 when e.event_type='made_ft' then 1 else 0 end) from game_events e where e.game_id=v_game_id and e.team_id=g.away_team_id and e.quarter=1), 0),
    away_q2 = coalesce((select sum(case when e.event_type='made_2' then 2 when e.event_type='made_3' then 3 when e.event_type='made_ft' then 1 else 0 end) from game_events e where e.game_id=v_game_id and e.team_id=g.away_team_id and e.quarter=2), 0),
    away_q3 = coalesce((select sum(case when e.event_type='made_2' then 2 when e.event_type='made_3' then 3 when e.event_type='made_ft' then 1 else 0 end) from game_events e where e.game_id=v_game_id and e.team_id=g.away_team_id and e.quarter=3), 0),
    away_q4 = coalesce((select sum(case when e.event_type='made_2' then 2 when e.event_type='made_3' then 3 when e.event_type='made_ft' then 1 else 0 end) from game_events e where e.game_id=v_game_id and e.team_id=g.away_team_id and e.quarter=4), 0)
  where g.id = v_game_id;
  return coalesce(new, old);
end;
$$ language plpgsql;

create trigger trg_sync_scores_insert
  after insert on game_events for each row execute function sync_game_scores();
create trigger trg_sync_scores_delete
  after delete on game_events for each row execute function sync_game_scores();

-- ─── FUNCTIONS ────────────────────────────────────────────────────────────

create or replace function get_box_score(p_game_id uuid)
returns table (
  player_id       uuid,
  player_name     text,
  jersey_number   int,
  team_id         uuid,
  points          bigint,
  rebounds_off    bigint,
  rebounds_def    bigint,
  rebounds_total  bigint,
  assists         bigint,
  steals          bigint,
  blocks          bigint,
  turnovers       bigint,
  fouls           bigint,
  fg_made         bigint,
  fg_attempted    bigint,
  three_made      bigint,
  three_attempted bigint,
  ft_made         bigint,
  ft_attempted    bigint
) as $$
begin
  return query
  select
    p.id,
    coalesce(p.display_name, p.full_name),
    tm.jersey_number,
    ge.team_id,
    coalesce(sum(case when ge.event_type='made_2' then 2 when ge.event_type='made_3' then 3 when ge.event_type='made_ft' then 1 else 0 end), 0),
    count(*) filter (where ge.event_type = 'rebound_off'),
    count(*) filter (where ge.event_type = 'rebound_def'),
    count(*) filter (where ge.event_type in ('rebound_off','rebound_def')),
    count(*) filter (where ge.event_type = 'assist'),
    count(*) filter (where ge.event_type = 'steal'),
    count(*) filter (where ge.event_type = 'block'),
    count(*) filter (where ge.event_type = 'turnover'),
    count(*) filter (where ge.event_type in ('foul_personal','foul_technical','foul_flagrant')),
    count(*) filter (where ge.event_type in ('made_2','made_3')),
    count(*) filter (where ge.event_type in ('made_2','missed_2','made_3','missed_3')),
    count(*) filter (where ge.event_type = 'made_3'),
    count(*) filter (where ge.event_type in ('made_3','missed_3')),
    count(*) filter (where ge.event_type = 'made_ft'),
    count(*) filter (where ge.event_type in ('made_ft','missed_ft'))
  from game_events ge
  join players p on p.id = ge.player_id
  left join team_members tm on tm.player_id = p.id and tm.team_id = ge.team_id
  where ge.game_id = p_game_id and ge.player_id is not null
  group by p.id, p.display_name, p.full_name, tm.jersey_number, ge.team_id
  order by 5 desc;
end;
$$ language plpgsql security definer;

-- ─── MATERIALIZED VIEWS ───────────────────────────────────────────────────

create materialized view player_career_stats as
select
  p.id as player_id,
  coalesce(p.display_name, p.full_name) as display_name,
  count(distinct ge.game_id) as games_played,
  coalesce(sum(case
    when ge.event_type = 'made_2'  then 2
    when ge.event_type = 'made_3'  then 3
    when ge.event_type = 'made_ft' then 1
    else 0 end), 0) as total_points,
  count(*) filter (where ge.event_type in ('rebound_off','rebound_def')) as total_rebounds,
  count(*) filter (where ge.event_type = 'assist')   as total_assists,
  count(*) filter (where ge.event_type = 'steal')    as total_steals,
  count(*) filter (where ge.event_type = 'block')    as total_blocks,
  count(*) filter (where ge.event_type = 'turnover') as total_turnovers,
  count(*) filter (where ge.event_type in ('made_2','made_3'))                          as fg_made,
  count(*) filter (where ge.event_type in ('made_2','missed_2','made_3','missed_3'))    as fg_attempted,
  count(*) filter (where ge.event_type = 'made_3')                                     as three_made,
  count(*) filter (where ge.event_type in ('made_3','missed_3'))                        as three_attempted,
  count(*) filter (where ge.event_type = 'made_ft')                                    as ft_made,
  count(*) filter (where ge.event_type in ('made_ft','missed_ft'))                     as ft_attempted
from players p
left join game_events ge on ge.player_id = p.id
group by p.id, p.display_name, p.full_name
with data;

create unique index on player_career_stats(player_id);

-- ─── ROW LEVEL SECURITY ───────────────────────────────────────────────────

alter table organizations    enable row level security;
alter table memberships      enable row level security;
alter table leagues          enable row level security;
alter table divisions        enable row level security;
alter table teams            enable row level security;
alter table players          enable row level security;
alter table team_members     enable row level security;
alter table venues           enable row level security;
alter table games            enable row level security;
alter table game_events      enable row level security;
alter table registrations    enable row level security;
alter table game_recaps      enable row level security;
alter table scorebook_uploads enable row level security;
alter table notifications    enable row level security;
alter table waitlist         enable row level security;

-- Organizations: public read, owner write
create policy "orgs_public_read"    on organizations for select using (true);
create policy "orgs_owner_insert"   on organizations for insert with check (auth.uid() = owner_user_id);
create policy "orgs_owner_update"   on organizations for update using (auth.uid() = owner_user_id);
create policy "orgs_owner_delete"   on organizations for delete using (auth.uid() = owner_user_id);

-- Memberships
create policy "memberships_read"    on memberships for select using (auth.uid() = user_id or exists (select 1 from organizations where id = organization_id and owner_user_id = auth.uid()));
create policy "memberships_director_write" on memberships for all using (exists (select 1 from organizations where id = organization_id and owner_user_id = auth.uid()));

-- Leagues: public if is_public; directors manage theirs
create policy "leagues_public_read" on leagues for select using (is_public = true or exists (select 1 from memberships m where m.league_id = leagues.id and m.user_id = auth.uid() and m.role in ('director','scorekeeper')) or exists (select 1 from organizations o where o.id = leagues.organization_id and o.owner_user_id = auth.uid()));
create policy "leagues_director_insert" on leagues for insert with check (exists (select 1 from organizations where id = organization_id and owner_user_id = auth.uid()));
create policy "leagues_director_update" on leagues for update using (exists (select 1 from organizations where id = organization_id and owner_user_id = auth.uid()));
create policy "leagues_director_delete" on leagues for delete using (exists (select 1 from organizations where id = organization_id and owner_user_id = auth.uid()));

-- Divisions, teams, venues: follow parent league's director
create policy "divisions_public_read"   on divisions for select using (exists (select 1 from leagues where id = league_id and is_public = true));
create policy "divisions_director_write" on divisions for all using (exists (select 1 from leagues l join organizations o on o.id = l.organization_id where l.id = league_id and o.owner_user_id = auth.uid()));

create policy "teams_public_read"       on teams for select using (true);
create policy "teams_director_insert"   on teams for insert with check (exists (select 1 from divisions d join leagues l on l.id = d.league_id join organizations o on o.id = l.organization_id where d.id = division_id and o.owner_user_id = auth.uid()));
create policy "teams_director_update"   on teams for update using (auth.uid() = manager_user_id or exists (select 1 from divisions d join leagues l on l.id = d.league_id join organizations o on o.id = l.organization_id where d.id = division_id and o.owner_user_id = auth.uid()));
create policy "teams_director_delete"   on teams for delete using (exists (select 1 from divisions d join leagues l on l.id = d.league_id join organizations o on o.id = l.organization_id where d.id = division_id and o.owner_user_id = auth.uid()));

create policy "venues_read"             on venues for select using (true);
create policy "venues_director_write"   on venues for all using (exists (select 1 from organizations where id = organization_id and owner_user_id = auth.uid()));

-- Players: public read, self-managed
create policy "players_public_read"     on players for select using (true);
create policy "players_self_insert"     on players for insert with check (auth.uid() = user_id);
create policy "players_self_update"     on players for update using (auth.uid() = user_id);

-- Team members: public read, director/manager write
create policy "team_members_public_read" on team_members for select using (true);
create policy "team_members_director_write" on team_members for all using (exists (select 1 from teams t join divisions d on d.id = t.division_id join leagues l on l.id = d.league_id join organizations o on o.id = l.organization_id where t.id = team_id and (o.owner_user_id = auth.uid() or t.manager_user_id = auth.uid())));

-- Games: public read for public leagues; directors write
create policy "games_public_read"       on games for select using (exists (select 1 from leagues where id = league_id and is_public = true));
create policy "games_director_insert"   on games for insert with check (exists (select 1 from leagues l join organizations o on o.id = l.organization_id where l.id = league_id and o.owner_user_id = auth.uid()));
create policy "games_director_update"   on games for update using (exists (select 1 from leagues l join organizations o on o.id = l.organization_id where l.id = league_id and o.owner_user_id = auth.uid()));
create policy "games_director_delete"   on games for delete using (exists (select 1 from leagues l join organizations o on o.id = l.organization_id where l.id = league_id and o.owner_user_id = auth.uid()));

-- Game events: public read for public leagues; scorekeeper/director insert; director delete (undo)
create policy "events_public_read"      on game_events for select using (exists (select 1 from games g join leagues l on l.id = g.league_id where g.id = game_id and l.is_public = true));
create policy "events_scorekeeper_insert" on game_events for insert with check (exists (select 1 from games g where g.id = game_id and (g.scorekeeper_user_id = auth.uid() or exists (select 1 from leagues l join organizations o on o.id = l.organization_id where l.id = g.league_id and o.owner_user_id = auth.uid()))));
create policy "events_director_delete"  on game_events for delete using (exists (select 1 from games g join leagues l on l.id = g.league_id join organizations o on o.id = l.organization_id where g.id = game_id and o.owner_user_id = auth.uid()));

-- Registrations: user sees own; director sees league's
create policy "registrations_user_read" on registrations for select using (auth.uid() = user_id or exists (select 1 from leagues l join organizations o on o.id = l.organization_id where l.id = league_id and o.owner_user_id = auth.uid()));
create policy "registrations_user_insert" on registrations for insert with check (auth.uid() = user_id);
create policy "registrations_director_update" on registrations for update using (exists (select 1 from leagues l join organizations o on o.id = l.organization_id where l.id = league_id and o.owner_user_id = auth.uid()));

-- Recaps + uploads: public read
create policy "recaps_public_read"      on game_recaps for select using (true);
create policy "scorebook_public_read"   on scorebook_uploads for select using (true);
create policy "scorebook_auth_insert"   on scorebook_uploads for insert with check (auth.uid() = uploaded_by_user_id);

-- Notifications: user reads own
create policy "notifications_user_read" on notifications for select using (auth.uid() = user_id);

-- Waitlist: anyone can insert
create policy "waitlist_insert"         on waitlist for insert with check (true);

-- ─── ROLE GRANTS ──────────────────────────────────────────────────────────
-- service_role bypasses RLS but still needs SQL-level privileges.
-- These are required for admin scripts and server-side seeding.
grant all on all tables    in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant all on all routines  in schema public to service_role;
