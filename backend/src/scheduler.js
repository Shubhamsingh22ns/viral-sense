// ============================================================
//  scheduler.js  —  Cron-based scan loop
//  Runs every 30 min, batches Apify calls efficiently
// ============================================================

const cron = require("node-cron");
const db = require("./db");
const scraper = require("./scraper");
const { scorePosts } = require("./viralScore");
const { fireViralAlert } = require("./alerts");

// ── Config ───────────────────────────────────────────────────
const SCAN_INTERVAL = "*/30 * * * *"; // every 30 minutes
const APIFY_BATCH_SIZE = 25; // max accounts per Apify run (cost control)
const HOURS_WINDOW = 24; // only score posts from last 24h

// ── Main Scan ────────────────────────────────────────────────

async function runScan() {
  const startTime = Date.now();
  console.log(
    `\n[Scheduler] ═══ Scan started at ${new Date().toISOString()} ═══`,
  );

  try {
    const accounts = await db.getTrackedAccounts();
    if (accounts.length === 0) {
      console.log("[Scheduler] No tracked accounts. Add some via the API.");
      return;
    }

    console.log(
      `[Scheduler] Scanning ${accounts.length} accounts in batches of ${APIFY_BATCH_SIZE}`,
    );

    // Split into batches to avoid huge Apify runs
    const batches = chunkArray(
      accounts.map((a) => a.username),
      APIFY_BATCH_SIZE,
    );
    let totalPosts = 0;
    let viralFound = 0;

    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      console.log(
        `[Scheduler] Batch ${i + 1}/${batches.length}: ${batch.join(", ")}`,
      );

      try {
        // 1. Scrape posts via Apify
        const rawPosts = await scraper.scrapeInstagramPosts(batch);

        // Filter to last 24h only
        const recentPosts = rawPosts.filter((p) =>
          isRecent(p.timestamp, HOURS_WINDOW),
        );
        console.log(
          `[Scheduler] Batch ${i + 1}: ${recentPosts.length} posts in last ${HOURS_WINDOW}h`,
        );

        if (recentPosts.length === 0) continue;

        // 2. Build account stats map for scoring
        const statsMap = await buildStatsMap(batch, accounts);

        // 3. Score all posts
        const scoredPosts = scorePosts(recentPosts, statsMap);

        // 4. Persist to DB + fire alerts
        for (const post of scoredPosts) {
          await db.upsertPost(post, post.scoring);
          totalPosts++;

          if (post.isViral) {
            viralFound++;
            console.log(
              `[Scheduler] 🔥 VIRAL: @${post.username} — Score: ${post.viralScore}% | ${post.likes} likes`,
            );

            // Only alert once per post
            const channels = await fireViralAlert(post);
            if (channels.length > 0) {
              await db.markAlerted(post.postId, channels);
            }
          }
        }

        // 5. Update rolling averages
        for (const username of batch) {
          await db.updateAccountStats(username);
        }
      } catch (batchErr) {
        console.error(`[Scheduler] Batch ${i + 1} failed:`, batchErr.message);
        // Continue with next batch, don't abort entire scan
      }

      // Small delay between batches to avoid Apify rate limits
      if (i < batches.length - 1) await sleep(3000);
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(
      `[Scheduler] ═══ Scan complete in ${elapsed}s | ${totalPosts} posts | ${viralFound} viral ═══\n`,
    );
  } catch (err) {
    console.error("[Scheduler] Fatal scan error:", err);
  }
}

// ── Helpers ──────────────────────────────────────────────────

async function buildStatsMap(usernames, allAccounts) {
  const statsMap = new Map();
  for (const username of usernames) {
    const acc = allAccounts.find((a) => a.username === username);
    if (acc) {
      statsMap.set(username, {
        avgLikes: acc.avg_likes || 0,
        avgComments: acc.avg_comments || 0,
        avgViews: acc.avg_views || 0,
        followers: acc.followers || 10000,
      });
    }
  }
  return statsMap;
}

function isRecent(isoTimestamp, hours) {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  return new Date(isoTimestamp).getTime() > cutoff;
}

function chunkArray(arr, size) {
  const chunks = [];
  for (let i = 0; i < arr.length; i += size)
    chunks.push(arr.slice(i, i + size));
  return chunks;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── Start ────────────────────────────────────────────────────

async function start() {
  await db.initDB();

  // Seed some default accounts if DB is empty
  const accounts = await db.getTrackedAccounts();
  if (accounts.length === 0) {
    const defaults = ["cristiano", "kyliejenner", "therock", "selenagomez"];
    for (const u of defaults) await db.addAccount(u);
    console.log("[Scheduler] Seeded default accounts");
  }

  // Run immediately on startup
  console.log("[Scheduler] Running initial scan...");
  await runScan();

  // Then schedule recurring scans
  cron.schedule(SCAN_INTERVAL, runScan);
  console.log(`[Scheduler] Cron scheduled: ${SCAN_INTERVAL}`);
}

module.exports = { start, runScan };
