-- Migration 002: Add scorekeeper_link_pin column to games table
-- 6-digit PIN for verbal handoff (director reads aloud, scorekeeper types at /scorekeeper)

alter table games
  add column if not exists scorekeeper_link_pin text;

-- Backfill existing games with a random 6-digit PIN
update games
set scorekeeper_link_pin = lpad(floor(random() * 1000000)::text, 6, '0')
where scorekeeper_link_pin is null;

-- Also add a read policy so scorekeepers can read game data via token
-- (without being authenticated) — needed for the scorekeeper UI to load
create policy "games_scorekeeper_token_read"
  on games for select
  using (scorekeeper_link_token is not null);
