CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  event_name TEXT NOT NULL CHECK (event_name IN ('page_view', 'product_view', 'add_to_cart', 'checkout_started', 'purchase', 'ai_chat_opened', 'cta_click', 'search')),
  path TEXT NOT NULL,
  session_token TEXT,
  user_id TEXT REFERENCES profiles(id) ON DELETE SET NULL,
  metadata_json TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_analytics_event_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_created_at ON analytics_events(created_at DESC);
