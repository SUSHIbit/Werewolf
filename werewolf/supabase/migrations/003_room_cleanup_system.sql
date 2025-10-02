-- Add last_activity_at column to rooms table
ALTER TABLE rooms ADD COLUMN last_activity_at TIMESTAMP DEFAULT NOW();

-- Update existing rows to have current timestamp
UPDATE rooms SET last_activity_at = created_at WHERE last_activity_at IS NULL;

-- Create index for efficient cleanup queries
CREATE INDEX idx_rooms_cleanup ON rooms(status, last_activity_at);

-- Function to update room activity timestamp
CREATE OR REPLACE FUNCTION update_room_activity()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE rooms
  SET last_activity_at = NOW()
  WHERE id = NEW.room_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update activity when players join/ready
CREATE TRIGGER trigger_update_room_activity_on_player_change
AFTER INSERT OR UPDATE ON players
FOR EACH ROW
EXECUTE FUNCTION update_room_activity();

-- Function to clean up empty rooms
CREATE OR REPLACE FUNCTION cleanup_empty_rooms()
RETURNS void AS $$
BEGIN
  DELETE FROM rooms
  WHERE id IN (
    SELECT r.id
    FROM rooms r
    LEFT JOIN players p ON r.id = p.room_id
    WHERE r.status = 'lobby'
    GROUP BY r.id
    HAVING COUNT(p.id) = 0
  );
END;
$$ LANGUAGE plpgsql;

-- Function to clean up inactive lobby rooms (30+ minutes old)
CREATE OR REPLACE FUNCTION cleanup_inactive_rooms()
RETURNS void AS $$
BEGIN
  DELETE FROM rooms
  WHERE status = 'lobby'
  AND last_activity_at < NOW() - INTERVAL '30 minutes';
END;
$$ LANGUAGE plpgsql;

-- Note: To run cleanup automatically, you need to set up pg_cron in Supabase
-- Or call these functions from a Supabase Edge Function scheduled via cron
-- Example pg_cron setup (requires Supabase Pro plan):
-- SELECT cron.schedule(
--   'cleanup-inactive-rooms',
--   '*/15 * * * *', -- Every 15 minutes
--   $$ SELECT cleanup_inactive_rooms(); SELECT cleanup_empty_rooms(); $$
-- );
