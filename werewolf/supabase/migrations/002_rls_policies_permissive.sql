-- Enable Row Level Security on all tables
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE night_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_log ENABLE ROW LEVEL SECURITY;

-- Permissive policies for friends-only game
-- These allow all operations without complex session checks

-- Rooms: Allow all operations
CREATE POLICY "Allow all on rooms"
  ON rooms FOR ALL
  USING (true)
  WITH CHECK (true);

-- Players: Allow all operations
CREATE POLICY "Allow all on players"
  ON players FOR ALL
  USING (true)
  WITH CHECK (true);

-- Night actions: Allow all operations
CREATE POLICY "Allow all on night_actions"
  ON night_actions FOR ALL
  USING (true)
  WITH CHECK (true);

-- Votes: Allow all operations
CREATE POLICY "Allow all on votes"
  ON votes FOR ALL
  USING (true)
  WITH CHECK (true);

-- Game log: Allow all operations
CREATE POLICY "Allow all on game_log"
  ON game_log FOR ALL
  USING (true)
  WITH CHECK (true);
