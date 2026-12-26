CREATE TABLE IF NOT EXISTS layout_pin_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS layout_pin_sessions_expiry ON layout_pin_sessions (expires_at);
CREATE TABLE IF NOT EXISTS layout_pin_attempts (
  bucket TEXT PRIMARY KEY,
  expires_at INTEGER NOT NULL,
  attempts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS layout_pin_attempts_expiry ON layout_pin_attempts (expires_at);
