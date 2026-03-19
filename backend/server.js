// ============================================================
//  server.js  —  REST API for the dashboard
// ============================================================

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./src/db");
const scraper = require("./src/scraper");
const { scorePosts } = require("./src/viralScore");
const { start: startScheduler, runScan } = require("./src/scheduler");

const app = express();
app.use(cors());
app.use(express.json());

// ── Accounts ─────────────────────────────────────────────────

// GET  /api/accounts  — list all tracked accounts
app.get("/api/accounts", async (req, res) => {
  const accounts = await db.getTrackedAccounts();
  res.json(accounts);
});

// POST /api/accounts  — add account(s)
// body: { usernames: ["cristiano", "kyliejenner"] }
app.post("/api/accounts", async (req, res) => {
  const { usernames } = req.body;
  if (!Array.isArray(usernames) || usernames.length === 0) {
    return res.status(400).json({ error: "usernames array required" });
  }
  for (const u of usernames) await db.addAccount(u.toLowerCase().trim());
  res.json({ added: usernames.length });
});

// DELETE /api/accounts/:username
app.delete("/api/accounts/:username", async (req, res) => {
  await db.removeAccount(req.params.username);
  res.json({ removed: req.params.username });
});

// ── Posts ─────────────────────────────────────────────────────

// GET /api/posts?hours=24&viral=true&limit=100
app.get("/api/posts", async (req, res) => {
  const { hours = 24, viral, limit = 100 } = req.query;
  const posts =
    viral === "true"
      ? await db.getViralPosts({ hours: +hours, limit: +limit })
      : await db.getAllRecentPosts({ hours: +hours, limit: +limit });
  res.json(posts);
});

// ── Scan ─────────────────────────────────────────────────────

// POST /api/scan  — trigger manual scan immediately
app.post("/api/scan", async (req, res) => {
  res.json({ message: "Scan started" });
  runScan().catch(console.error); // run async
});

// POST /api/scan/account  — scan a single account on demand
// body: { username: "cristiano" }
app.post("/api/scan/account", async (req, res) => {
  const { username } = req.body;
  if (!username) return res.status(400).json({ error: "username required" });

  try {
    const posts = await scraper.scrapeAccount(username);
    const stats = await db.getAccountStats(username);
    const statsMap = new Map([[username, stats || {}]]);
    const scored = scorePosts(posts, statsMap);

    for (const p of scored) await db.upsertPost(p, p.scoring);
    await db.updateAccountStats(username);

    res.json({
      scraped: posts.length,
      viral: scored.filter((p) => p.isViral).length,
      posts: scored,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Alerts ───────────────────────────────────────────────────

// GET /api/alerts?limit=50
app.get("/api/alerts", async (req, res) => {
  const { limit = 50 } = req.query;
  const alerts = await db.getAlertHistory({ limit: +limit });
  res.json(alerts);
});

// ── Stats ─────────────────────────────────────────────────────

// GET /api/stats  — dashboard summary
app.get("/api/stats", async (req, res) => {
  const [accounts, viralPosts, recentPosts] = await Promise.all([
    db.getTrackedAccounts(),
    db.getViralPosts({ hours: 24, limit: 500 }),
    db.getAllRecentPosts({ hours: 24, limit: 500 }),
  ]);

  const avgScore = recentPosts.length
    ? Math.floor(
        recentPosts.reduce((s, p) => s + (p.viral_score || 0), 0) /
          recentPosts.length,
      )
    : 0;

  res.json({
    trackedAccounts: accounts.length,
    postsLast24h: recentPosts.length,
    viralDetected: viralPosts.length,
    avgViralScore: avgScore,
    topViral: viralPosts.slice(0, 5),
  });
});

// ── Boot ─────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`[Server] API running on http://localhost:${PORT}`);
  await startScheduler();
});
