// The D1 schema the Worker's routes need, as idempotent DDL. It mirrors
// migrations/0001_init.sql statement for statement: the migration file stays
// the record for real deployments (applied with wrangler), and this module
// lets the Worker also work on a database that has not had it applied yet —
// a fresh local stack, a throwaway check environment — instead of answering
// 503 storage_unavailable from missing tables. CREATE TABLE IF NOT EXISTS
// keeps re-running safe; the batch is one round trip and runs once per
// isolate per database (cached below).
const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS shipsite_users (
  id TEXT PRIMARY KEY,
  sub TEXT UNIQUE,
  email TEXT,
  name TEXT,
  provider_customer_id TEXT,
  created_at TEXT NOT NULL
)`,
  `CREATE TABLE IF NOT EXISTS shipsite_sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT UNIQUE NOT NULL,
  user_sub TEXT NOT NULL,
  user_email TEXT,
  expires_at TEXT NOT NULL
)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_sub ON shipsite_sessions(user_sub)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_expiry ON shipsite_sessions(expires_at)`,
  `CREATE TABLE IF NOT EXISTS shipsite_subscriptions (
  user_sub TEXT PRIMARY KEY,
  tier TEXT,
  status TEXT NOT NULL DEFAULT 'free',
  billing_period TEXT,
  provider TEXT,
  provider_subscription_id TEXT,
  provider_price_id TEXT,
  provider_customer_id TEXT,
  period_start TEXT,
  period_end TEXT,
  updated_at TEXT NOT NULL
)`,
  // The stored deep-scan report: scores and pattern reasons only, never
  // excerpts of the visitor's writing (privacy promise).
  `CREATE TABLE IF NOT EXISTS shipsite_reports (
  id TEXT PRIMARY KEY,
  user_sub TEXT NOT NULL,
  created_at TEXT NOT NULL,
  words INTEGER NOT NULL,
  paragraph_count INTEGER NOT NULL,
  pct INTEGER NOT NULL,
  band_key TEXT NOT NULL,
  band_name TEXT NOT NULL,
  payload TEXT NOT NULL
)`,
  `CREATE INDEX IF NOT EXISTS idx_reports_sub ON shipsite_reports(user_sub, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  visitor TEXT,
  created_at TEXT
)`,
  `CREATE TABLE IF NOT EXISTS shipsite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  visitor TEXT,
  occurred_at TEXT NOT NULL
)`,
  `CREATE INDEX IF NOT EXISTS idx_events_time ON shipsite_events(occurred_at)`,
  // One row per checkout attempt; the webhook matches later provider events
  // by any id kept here.
  `CREATE TABLE IF NOT EXISTS shipsite_orders (
  id TEXT PRIMARY KEY,
  user_sub TEXT,
  tier TEXT,
  status TEXT,
  provider TEXT,
  provider_session_id TEXT UNIQUE,
  provider_subscription_id TEXT,
  provider_payment_id TEXT,
  provider_invoice_id TEXT,
  provider_customer_id TEXT,
  amount_usd REAL,
  landing TEXT,
  test INTEGER NOT NULL DEFAULT 0,
  created_at TEXT,
  updated_at TEXT
)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_sub ON shipsite_orders(user_sub)`,
];

const ensured = new WeakMap();

export async function ensureSchema(env) {
  const db = env?.DB;
  if (!db) return;
  let pending = ensured.get(db);
  if (!pending) {
    // A failed ensure clears the cache so the next request retries; the
    // handlers' own try/catch still answers a stable code meanwhile.
    pending = db
      .batch(SCHEMA_STATEMENTS.map((sql) => db.prepare(sql)))
      .then(() => undefined)
      .catch((error) => {
        ensured.delete(db);
        console.error("schema ensure failed", error);
      });
    ensured.set(db, pending);
  }
  await pending;
}
