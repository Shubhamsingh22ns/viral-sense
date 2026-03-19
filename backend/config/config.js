// ============================================================
//  config/config.js  —  Central configuration
//  Edit scan intervals, thresholds, and batch sizes here
// ============================================================

module.exports = {
  // ── Apify ─────────────────────────────────────────────────
  apify: {
    actorId: "apify/instagram-scraper",
    batchSize: 25, // accounts per Apify run (keep ≤ 25 to control cost)
    postsLimit: 12, // max posts fetched per account per run
  },

  // ── Scanning ──────────────────────────────────────────────
  scan: {
    cronInterval: "*/300 * * * *", // every 30 minutes
    windowHours: 24, // only score posts from last N hours
    batchDelay: 3000, // ms delay between Apify batches
  },

  // ── Viral Scoring ─────────────────────────────────────────
  scoring: {
    viralThreshold: 70, // score ≥ this = VIRAL

    weights: {
      engagementSpike: 40, // pts: spike vs 7-day rolling avg
      engagementRate: 25, // pts: (likes+comments) / followers
      growthVelocity: 20, // pts: likes per hour vs avg
      commentRatio: 10, // pts: comments / likes
      contentTypeBonus: 5, // pts: Reels > Carousel > Photo
    },

    // Engagement rate brackets (%)
    erBrackets: [
      { min: 6, pts: 25 },
      { min: 3, pts: 18 },
      { min: 1.5, pts: 12 },
      { min: 0.5, pts: 6 },
      { min: 0, pts: 0 },
    ],

    // Content type bonuses
    typeBonus: {
      Video: 5, // Reels
      Sidecar: 3, // Carousel
      Image: 1, // Photo
    },
  },

  // ── Alerts ────────────────────────────────────────────────
  alerts: {
    channels: ["telegram", "email"], // enable/disable per channel
    cooldownMinutes: 60, // don't re-alert same post within N min
  },

  // ── Server ────────────────────────────────────────────────
  server: {
    port: process.env.PORT || 3001,
    corsOrigin: process.env.CORS_ORIGIN || "*",
  },
};
