/**
 * Tipoff Database Types
 *
 * Derived from supabase/migrations/001_initial_schema.sql
 * Run `supabase gen types typescript` to regenerate from a live DB.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

/* ─── Enums ──────────────────────────────────────────────────────────────── */

export type LeagueType   = 'season' | 'tournament'
export type LeagueFormat = 'round_robin' | 'single_elim' | 'double_elim' | 'pool_play' | 'pool_to_bracket'
export type StatDetail   = 'lite' | 'standard' | 'full'
export type GameStatus   = 'scheduled' | 'in_progress' | 'final' | 'forfeited' | 'cancelled'
export type RegistrationStatus = 'pending' | 'paid' | 'refunded' | 'failed'
export type MemberRole   = 'director' | 'team_manager' | 'scorekeeper' | 'player'
export type FeeTier      = 'community' | 'standard' | 'premium'
export type SubscriptionTier   = 'free' | 'pro'
export type SubscriptionStatus = 'active' | 'cancelled' | 'past_due'
export type NotificationType   = 'email' | 'sms' | 'push'
export type NotificationStatus = 'pending' | 'sent' | 'failed'
export type UploadStatus = 'processing' | 'review' | 'confirmed' | 'failed'

export type EventType =
  | 'made_2'
  | 'made_3'
  | 'made_ft'
  | 'missed_2'
  | 'missed_3'
  | 'missed_ft'
  | 'assist'
  | 'rebound_off'
  | 'rebound_def'
  | 'steal'
  | 'block'
  | 'turnover'
  | 'foul_personal'
  | 'foul_technical'
  | 'foul_flagrant'
  | 'substitution_in'
  | 'substitution_out'
  | 'timeout'
  | 'quarter_start'
  | 'quarter_end'
  | 'jump_ball'

/* ─── Table Row Types ────────────────────────────────────────────────────── */

export interface Organization {
  id: string
  name: string
  slug: string
  owner_user_id: string
  stripe_account_id: string | null
  stripe_charges_enabled: boolean
  logo_url: string | null
  primary_color: string
  subscription_tier: SubscriptionTier
  subscription_status: SubscriptionStatus
  created_at: string
  updated_at: string
}

export interface Membership {
  id: string
  user_id: string
  organization_id: string | null
  league_id: string | null
  team_id: string | null
  role: MemberRole
  created_at: string
}

export interface League {
  id: string
  organization_id: string
  name: string
  slug: string
  league_type: LeagueType
  format: LeagueFormat
  stat_detail: StatDetail
  game_length_minutes: number
  quarter_count: number
  season_start: string | null
  season_end: string | null
  registration_open: boolean
  registration_fee_cents: number
  platform_fee_tier: FeeTier
  is_public: boolean
  roster_public: boolean
  cover_image_url: string | null
  prize_pool_cents: number
  description: string | null
  rules_url: string | null
  created_at: string
  updated_at: string
}

export interface Division {
  id: string
  league_id: string
  name: string
  age_group: string | null
  gender: string | null
  max_roster_size: number
  created_at: string
}

export interface Team {
  id: string
  division_id: string
  name: string
  short_name: string | null
  logo_url: string | null
  color_primary: string
  manager_user_id: string | null
  seed: number | null
  wins: number
  losses: number
  draws: number
  points_for: number
  points_against: number
  created_at: string
  updated_at: string
}

export interface Player {
  id: string
  user_id: string | null
  full_name: string
  display_name: string | null
  date_of_birth: string | null
  height_inches: number | null
  position: string | null
  bio: string | null
  avatar_url: string | null
  created_at: string
}

export interface TeamMember {
  id: string
  team_id: string
  player_id: string
  jersey_number: number | null
  is_starter: boolean
  joined_at: string
  left_at: string | null
}

export interface Venue {
  id: string
  organization_id: string
  name: string
  address: string | null
  courts: string[]
  created_at: string
}

export interface Game {
  id: string
  league_id: string
  home_team_id: string | null
  away_team_id: string | null
  venue_id: string | null
  court: string | null
  scheduled_at: string
  status: GameStatus
  home_score: number
  away_score: number
  // Live clock
  current_quarter: number
  clock_seconds_remaining: number | null
  // Quarter-by-quarter scores
  home_q1: number
  home_q2: number
  home_q3: number
  home_q4: number
  away_q1: number
  away_q2: number
  away_q3: number
  away_q4: number
  home_ot: number | null
  away_ot: number | null
  // Scorekeeper handoff
  scorekeeper_user_id: string | null
  scorekeeper_link_token: string
  scorekeeper_started_at: string | null
  // Tournament bracket
  tournament_round: string | null
  bracket_position: number | null
  feeds_into_game_id: string | null
  feeds_into_slot: 'home' | 'away' | null
  created_at: string
  updated_at: string
}

export interface GameEvent {
  id: string
  game_id: string
  team_id: string | null
  player_id: string | null
  event_type: EventType
  quarter: number
  clock_seconds: number | null
  assisted_by_player_id: string | null
  metadata: Json
  entered_at: string
  entered_by_user_id: string | null
}

export interface Registration {
  id: string
  league_id: string
  player_id: string | null
  team_id: string | null
  user_id: string | null
  amount_cents: number
  platform_fee_cents: number
  stripe_payment_intent_id: string | null
  stripe_checkout_session_id: string | null
  status: RegistrationStatus
  paid_at: string | null
  created_at: string
}

export interface GameRecap {
  id: string
  game_id: string
  headline: string | null
  subhead: string | null
  body: string | null
  star_player_id: string | null
  model_used: string
  tokens_used: number
  generated_at: string
  published: boolean
  edited_by_user_id: string | null
}

export interface ScorebookUpload {
  id: string
  game_id: string
  uploaded_by_user_id: string | null
  image_url: string
  status: UploadStatus
  extracted_data: Json | null
  confidence_score: number | null
  flagged_fields: string[] | null
  created_at: string
  confirmed_at: string | null
}

export interface Notification {
  id: string
  user_id: string | null
  league_id: string | null
  type: NotificationType
  subject: string | null
  body: string
  recipient: string
  status: NotificationStatus
  sent_at: string | null
  created_at: string
}

export interface Waitlist {
  id: string
  email: string
  source: string
  created_at: string
}

/* ─── Composite / Query Result Types ─────────────────────────────────────── */

export interface GameWithTeams extends Game {
  home_team: Team
  away_team: Team
  league: Pick<League, 'id' | 'name' | 'slug' | 'league_type' | 'format'>
}

export interface TeamWithPlayers extends Team {
  players: (Player & { jersey_number: number | null; is_starter: boolean })[]
}

export interface PlayerCareerStats {
  player_id: string
  display_name: string
  games_played: number
  total_points: number
  total_rebounds: number
  total_assists: number
  total_steals: number
  total_blocks: number
  total_turnovers: number
  fg_made: number
  fg_attempted: number
  three_made: number
  three_attempted: number
  ft_made: number
  ft_attempted: number
}

export interface BoxScoreRow {
  player_id: string
  player_name: string
  jersey_number: number | null
  team_id: string
  points: number
  rebounds_off: number
  rebounds_def: number
  rebounds_total: number
  assists: number
  steals: number
  blocks: number
  turnovers: number
  fouls: number
  fg_made: number
  fg_attempted: number
  three_made: number
  three_attempted: number
  ft_made: number
  ft_attempted: number
}

/* ─── Supabase Database Schema Type ──────────────────────────────────────── */

export interface Database {
  public: {
    Tables: {
      organizations: {
        Row: Organization
        Insert: Omit<Organization, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Organization, 'id' | 'created_at'>>
        Relationships: []
      }
      memberships: {
        Row: Membership
        Insert: Omit<Membership, 'id' | 'created_at'>
        Update: Partial<Omit<Membership, 'id' | 'created_at'>>
        Relationships: []
      }
      leagues: {
        Row: League
        Insert: Omit<League, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<League, 'id' | 'created_at'>>
        Relationships: []
      }
      divisions: {
        Row: Division
        Insert: Omit<Division, 'id' | 'created_at'>
        Update: Partial<Omit<Division, 'id' | 'created_at'>>
        Relationships: []
      }
      teams: {
        Row: Team
        Insert: Omit<Team, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Team, 'id' | 'created_at'>>
        Relationships: []
      }
      players: {
        Row: Player
        Insert: Omit<Player, 'id' | 'created_at'>
        Update: Partial<Omit<Player, 'id' | 'created_at'>>
        Relationships: []
      }
      team_members: {
        Row: TeamMember
        Insert: Omit<TeamMember, 'id' | 'joined_at'>
        Update: Partial<Omit<TeamMember, 'id' | 'joined_at'>>
        Relationships: []
      }
      venues: {
        Row: Venue
        Insert: Omit<Venue, 'id' | 'created_at'>
        Update: Partial<Omit<Venue, 'id' | 'created_at'>>
        Relationships: []
      }
      games: {
        Row: Game
        Insert: Omit<Game, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Game, 'id' | 'created_at'>>
        Relationships: []
      }
      game_events: {
        Row: GameEvent
        Insert: Omit<GameEvent, 'id' | 'entered_at'>
        Update: Partial<Omit<GameEvent, 'id' | 'entered_at'>>
        Relationships: []
      }
      registrations: {
        Row: Registration
        Insert: Omit<Registration, 'id' | 'created_at'>
        Update: Partial<Omit<Registration, 'id' | 'created_at'>>
        Relationships: []
      }
      game_recaps: {
        Row: GameRecap
        Insert: Omit<GameRecap, 'id' | 'generated_at'>
        Update: Partial<Omit<GameRecap, 'id'>>
        Relationships: []
      }
      scorebook_uploads: {
        Row: ScorebookUpload
        Insert: Omit<ScorebookUpload, 'id' | 'created_at'>
        Update: Partial<Omit<ScorebookUpload, 'id' | 'created_at'>>
        Relationships: []
      }
      notifications: {
        Row: Notification
        Insert: Omit<Notification, 'id' | 'created_at'>
        Update: Partial<Omit<Notification, 'id' | 'created_at'>>
        Relationships: []
      }
      waitlist: {
        Row: Waitlist
        Insert: Omit<Waitlist, 'id' | 'created_at'>
        Update: Partial<Omit<Waitlist, 'id' | 'created_at'>>
        Relationships: []
      }
    }
    Views: {
      player_career_stats: {
        Row: PlayerCareerStats
      }
    }
    Functions: {
      get_box_score: {
        Args: { p_game_id: string }
        Returns: BoxScoreRow[]
      }
    }
    Enums: {
      league_type: LeagueType
      league_format: LeagueFormat
      stat_detail: StatDetail
      game_status: GameStatus
      registration_status: RegistrationStatus
      member_role: MemberRole
      event_type: EventType
      fee_tier: FeeTier
      subscription_tier: SubscriptionTier
      subscription_status: SubscriptionStatus
    }
  }
}
