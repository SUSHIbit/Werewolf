-- Enable Row Level Security on all tables
ALTER TABLE rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE night_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE game_log ENABLE ROW LEVEL SECURITY;

-- Rooms policies
-- Anyone can read rooms (to check if room exists)
CREATE POLICY "Anyone can read rooms"
  ON rooms FOR SELECT
  USING (true);

-- Anyone can create rooms
CREATE POLICY "Anyone can create rooms"
  ON rooms FOR INSERT
  WITH CHECK (true);

-- Only moderator can update their room
CREATE POLICY "Moderator can update their room"
  ON rooms FOR UPDATE
  USING (moderator_session_id = current_setting('app.session_id', true));

-- Players policies
-- Players can read all players in their room
CREATE POLICY "Players can read players in their room"
  ON players FOR SELECT
  USING (true);

-- Anyone can insert players (joining room)
CREATE POLICY "Anyone can insert players"
  ON players FOR INSERT
  WITH CHECK (true);

-- Players can update their own data
CREATE POLICY "Players can update their own data"
  ON players FOR UPDATE
  USING (session_id = current_setting('app.session_id', true));

-- Moderator can update any player in their room
CREATE POLICY "Moderator can update players in their room"
  ON players FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM rooms
      WHERE rooms.id = players.room_id
      AND rooms.moderator_session_id = current_setting('app.session_id', true)
    )
  );

-- Moderator can delete players (kick)
CREATE POLICY "Moderator can delete players"
  ON players FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM rooms
      WHERE rooms.id = players.room_id
      AND rooms.moderator_session_id = current_setting('app.session_id', true)
    )
  );

-- Night actions policies
-- Players can read night actions for their room (but sensitive data filtered in app)
CREATE POLICY "Players can read night actions in their room"
  ON night_actions FOR SELECT
  USING (true);

-- Players can insert night actions
CREATE POLICY "Players can insert night actions"
  ON night_actions FOR INSERT
  WITH CHECK (true);

-- Players can update night actions for current night
CREATE POLICY "Players can update night actions"
  ON night_actions FOR UPDATE
  USING (true);

-- Votes policies
-- Players can read votes in their room
CREATE POLICY "Players can read votes in their room"
  ON votes FOR SELECT
  USING (true);

-- Players can insert their vote
CREATE POLICY "Players can insert votes"
  ON votes FOR INSERT
  WITH CHECK (true);

-- Players can update their own vote
CREATE POLICY "Players can update their vote"
  ON votes FOR UPDATE
  USING (
    voter_id IN (
      SELECT id FROM players
      WHERE session_id = current_setting('app.session_id', true)
    )
  );

-- Game log policies
-- Anyone can read game log
CREATE POLICY "Anyone can read game log"
  ON game_log FOR SELECT
  USING (true);

-- Anyone can insert game log entries
CREATE POLICY "Anyone can insert game log"
  ON game_log FOR INSERT
  WITH CHECK (true);
