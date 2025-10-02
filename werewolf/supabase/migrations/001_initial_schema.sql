-- Create enums
CREATE TYPE room_status AS ENUM ('lobby', 'night', 'day', 'ended');
CREATE TYPE player_role AS ENUM ('werewolf', 'doctor', 'detective', 'townsman');
CREATE TYPE game_phase AS ENUM ('night', 'day');

-- Create rooms table
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_name TEXT UNIQUE NOT NULL,
  moderator_session_id TEXT NOT NULL,
  status room_status DEFAULT 'lobby',
  current_day INTEGER DEFAULT 0,
  settings JSONB DEFAULT '{
    "first_night_kill_enabled": true,
    "night_timer": 30,
    "day_timer": 180
  }'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create players table
CREATE TABLE players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  username TEXT,
  role player_role,
  is_ready BOOLEAN DEFAULT FALSE,
  is_alive BOOLEAN DEFAULT TRUE,
  is_moderator BOOLEAN DEFAULT FALSE,
  death_info JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, session_id)
);

-- Create night_actions table
CREATE TABLE night_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  werewolf_targets TEXT[] DEFAULT '{}',
  doctor_target TEXT,
  detective_target TEXT,
  detective_result TEXT,
  kill_result TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, day_number)
);

-- Create votes table
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  voter_id UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  target_id UUID REFERENCES players(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(room_id, day_number, voter_id)
);

-- Create game_log table
CREATE TABLE game_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  day_number INTEGER NOT NULL,
  phase game_phase NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX idx_players_room_id ON players(room_id);
CREATE INDEX idx_players_session_id ON players(session_id);
CREATE INDEX idx_night_actions_room_id ON night_actions(room_id);
CREATE INDEX idx_votes_room_id ON votes(room_id);
CREATE INDEX idx_votes_day_number ON votes(day_number);
CREATE INDEX idx_game_log_room_id ON game_log(room_id);
CREATE INDEX idx_rooms_room_name ON rooms(room_name);
