// ============================================================
//  db.js  —  PostgreSQL database layer
//  Stores posts, account stats, and alerts history
// ============================================================

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : false,
});

// ── Schema Setup ────────────────────────────────────────────

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tracked_accounts (
      username      TEXT PRIMARY KEY,
      added_at      TIMESTAMPTZ DEFAULT NOW(),
      is_active     BOOLEAN DEFAULT TRUE,
      followers     BIGINT DEFAULT 0,
      avg_likes     FLOAT DEFAULT 0,
      avg_comments  FLOAT DEFAULT 0,
      avg_views     FLOAT DEFAULT 0,
      last_scraped  TIMESTAMPTZ
    );

    CREATE TABLE IF NOT EXISTS posts (
      post_id       TEXT PRIMARY KEY,
      short_code    TEXT,
      username      TEXT REFERENCES tracked_accounts(username),
      caption       TEXT,
      likes         BIGINT DEFAULT 0,
      comments      BIGINT DEFAULT 0,
      video_views   BIGINT DEFAULT 0,
      type          TEXT,
      url           TEXT,
      display_url   TEXT,
      hashtags      TEXT[],
      timestamp     TIMESTAMPTZ,
      viral_score   FLOAT DEFAULT 0,
      is_viral      BOOLEAN DEFAULT FALSE,
      spike_ratio   FLOAT DEFAULT 0,
      eng_rate      FLOAT DEFAULT 0,
      velocity_score FLOAT DEFAULT 0,
      likes_per_hour FLOAT DEFAULT 0,
      scraped_at    TIMESTAMPTZ DEFAULT NOW(),
      alerted       BOOLEAN DEFAULT FALSE
    );

    CREATE TABLE IF NOT EXISTS viral_alerts (
      id            SERIAL PRIMARY KEY,
      post_id       TEXT REFERENCES posts(post_id),
      username      TEXT,
      viral_score   FLOAT,
      likes         BIGINT,
      alert_type    TEXT,    -- 'viral_detected' | 'spike' | 'velocity'
      sent_at       TIMESTAMPTZ DEFAULT NOW(),
      channels      TEXT[]   -- ['telegram', 'email']
    );

    CREATE INDEX IF NOT EXISTS idx_posts_username    ON posts(username);
    CREATE INDEX IF NOT EXISTS idx_posts_timestamp   ON posts(timestamp DESC);
    CREATE INDEX IF NOT EXISTS idx_posts_viral_score ON posts(viral_score DESC);
    CREATE INDEX IF NOT EXISTS idx_posts_is_viral    ON posts(is_viral) WHERE is_viral = TRUE;
  `);

  console.log("[DB] Schema initialized");
}

// ── Tracked Accounts ────────────────────────────────────────

async function getTrackedAccounts() {
  const { rows } = await pool.query(
    "SELECT * FROM tracked_accounts WHERE is_active = TRUE ORDER BY username",
  );
  return rows;
}

async function addAccount(username) {
  await pool.query(
    `INSERT INTO tracked_accounts (username) VALUES ($1) ON CONFLICT (username) DO UPDATE SET is_active = TRUE`,
    [username],
  );
}

async function removeAccount(username) {
  await pool.query(
    "UPDATE tracked_accounts SET is_active = FALSE WHERE username = $1",
    [username],
  );
}

async function getAccountStats(username) {
  const { rows } = await pool.query(
    "SELECT * FROM tracked_accounts WHERE username = $1",
    [username],
  );
  return rows[0] || null;
}

/**
 * Recompute rolling 7-day averages from stored posts and save to account
 */
async function updateAccountStats(username) {
  const { rows } = await pool.query(
    `SELECT AVG(likes) avg_likes, AVG(comments) avg_comments, AVG(video_views) avg_views,
            MAX(likes) max_likes
     FROM posts
     WHERE username = $1
       AND timestamp > NOW() - INTERVAL '7 days'`,
    [username],
  );

  if (!rows[0]?.avg_likes) return;

  const { avg_likes, avg_comments, avg_views } = rows[0];
  await pool.query(
    `UPDATE tracked_accounts
     SET avg_likes = $1, avg_comments = $2, avg_views = $3, last_scraped = NOW()
     WHERE username = $4`,
    [avg_likes, avg_comments, avg_views, username],
  );
}

// ── Posts ───────────────────────────────────────────────────

async function upsertPost(post, scoring) {
  await pool.query(
    `INSERT INTO posts (
       post_id, short_code, username, caption, likes, comments,
       video_views, type, url, display_url, hashtags, timestamp,
       viral_score, is_viral, spike_ratio, eng_rate, velocity_score, likes_per_hour, scraped_at
     ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,NOW())
     ON CONFLICT (post_id) DO UPDATE SET
       likes          = EXCLUDED.likes,
       comments       = EXCLUDED.comments,
       video_views    = EXCLUDED.video_views,
       viral_score    = EXCLUDED.viral_score,
       is_viral       = EXCLUDED.is_viral,
       spike_ratio    = EXCLUDED.spike_ratio,
       eng_rate       = EXCLUDED.eng_rate,
       velocity_score = EXCLUDED.velocity_score,
       likes_per_hour = EXCLUDED.likes_per_hour,
       scraped_at     = NOW()`,
    [
      post.postId,
      post.shortCode,
      post.username,
      post.caption,
      post.likes,
      post.comments,
      post.videoViews || 0,
      post.type,
      post.url,
      post.displayUrl,
      post.hashtags,
      post.timestamp,
      scoring.totalScore,
      scoring.totalScore >= 70,
      scoring.spikeRatio,
      scoring.engRate,
      scoring.velocityScore,
      scoring.likesPerHour,
    ],
  );
}

async function getViralPosts({ limit = 50, hours = 24 } = {}) {
  const { rows } = await pool.query(
    `SELECT p.*, a.followers, a.avg_likes
     FROM posts p
     JOIN tracked_accounts a ON p.username = a.username
     WHERE p.timestamp > NOW() - INTERVAL '${hours} hours'
       AND p.is_viral = TRUE
     ORDER BY p.viral_score DESC
     LIMIT $1`,
    [limit],
  );
  return rows;
}

async function getAllRecentPosts({ limit = 200, hours = 24 } = {}) {
  const { rows } = await pool.query(
    `SELECT p.*, a.followers, a.avg_likes
     FROM posts p
     JOIN tracked_accounts a ON p.username = a.username
     WHERE p.timestamp > NOW() - INTERVAL '${hours} hours'
     ORDER BY p.viral_score DESC
     LIMIT $1`,
    [limit],
  );
  return rows;
}

// ── Alerts ──────────────────────────────────────────────────

async function markAlerted(postId, channels) {
  await pool.query("UPDATE posts SET alerted = TRUE WHERE post_id = $1", [
    postId,
  ]);
  await pool.query(
    `INSERT INTO viral_alerts (post_id, username, viral_score, likes, alert_type, channels)
     SELECT post_id, username, viral_score, likes, 'viral_detected', $2
     FROM posts WHERE post_id = $1`,
    [postId, channels],
  );
}

async function getUnalertedViral() {
  const { rows } = await pool.query(
    `SELECT * FROM posts
     WHERE is_viral = TRUE AND alerted = FALSE
     ORDER BY viral_score DESC`,
  );
  return rows;
}

async function getAlertHistory({ limit = 50 } = {}) {
  const { rows } = await pool.query(
    `SELECT va.*, p.url, p.display_url, p.type, p.caption
     FROM viral_alerts va
     JOIN posts p ON va.post_id = p.post_id
     ORDER BY va.sent_at DESC
     LIMIT $1`,
    [limit],
  );
  return rows;
}

module.exports = {
  initDB,
  pool,
  getTrackedAccounts,
  addAccount,
  removeAccount,
  getAccountStats,
  updateAccountStats,
  upsertPost,
  getViralPosts,
  getAllRecentPosts,
  markAlerted,
  getUnalertedViral,
  getAlertHistory,
};
