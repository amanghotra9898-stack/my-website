-- SDX PLAYS ratings & reviews — Cloudflare D1 (database: sdx-analytics)
-- Run once: Cloudflare dashboard -> D1 -> sdx-analytics -> Console -> paste this file -> Execute.
CREATE TABLE IF NOT EXISTS reviews (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  game       TEXT    NOT NULL,
  stars      INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  name       TEXT    NOT NULL,
  body       TEXT    NOT NULL DEFAULT '',
  device     TEXT    NOT NULL,              -- random id kept in the visitor's browser (one review per game per browser)
  src        TEXT    NOT NULL,              -- one-way hash of the IP address (rate limiting only, no raw IP stored)
  created_at INTEGER NOT NULL,              -- Unix ms
  updated_at INTEGER NOT NULL,
  hidden     INTEGER NOT NULL DEFAULT 0     -- 1 = removed by admin
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_reviews_game_device ON reviews (game, device);
CREATE INDEX IF NOT EXISTS idx_reviews_game_time ON reviews (game, hidden, updated_at);
CREATE INDEX IF NOT EXISTS idx_reviews_src_time ON reviews (src, updated_at);

-- Remove a bad review (find its id first):
--   SELECT id, game, name, body FROM reviews ORDER BY id DESC LIMIT 50;
--   UPDATE reviews SET hidden = 1 WHERE id = 123;
