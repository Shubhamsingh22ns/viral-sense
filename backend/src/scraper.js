// ============================================================
//  scraper.js  —  Apify Instagram Actor integration
//  Fetches recent posts for all tracked accounts
// ============================================================

const { ApifyClient } = require("apify-client");
const db = require("./db");

const client = new ApifyClient({ token: process.env.APIFY_API_TOKEN });

// Apify's official Instagram Post Scraper actor ID
const ACTOR_ID = "apify/instagram-scraper";

/**
 * Scrape recent posts (last 24h) for a list of usernames
 * @param {string[]} usernames
 * @returns {Promise<Post[]>}
 */
async function scrapeInstagramPosts(usernames) {
  console.log(`[Apify] Starting scrape for ${usernames.length} accounts...`);

  const run = await client.actor(ACTOR_ID).call({
    directUrls: usernames.map((u) => `https://www.instagram.com/${u}/`),
    resultsType: "posts",
    resultsLimit: 12, // last ~12 posts per account
    addParentData: false,
    scrapePostsUntilDate: getYesterdayISO(),
  });

  console.log(`[Apify] Run ID: ${run.id} | Status: ${run.status}`);

  // Pull results from Apify dataset
  const { items } = await client.dataset(run.defaultDatasetId).listItems();

  console.log(`[Apify] Retrieved ${items.length} posts total`);
  return items.map(normalizePost);
}

/**
 * Scrape a single account (used for on-demand checks)
 * @param {string} username
 * @returns {Promise<Post[]>}
 */
async function scrapeAccount(username) {
  return scrapeInstagramPosts([username]);
}

/**
 * Normalize Apify's raw post object to our internal Post schema
 */
function normalizePost(raw) {
  return {
    postId: raw.id || raw.shortCode,
    shortCode: raw.shortCode,
    username: raw.ownerUsername,
    fullName: raw.ownerFullName,
    followers: raw.followersCount || 0,
    caption: (raw.caption || "").slice(0, 300),
    likes: raw.likesCount || 0,
    comments: raw.commentsCount || 0,
    videoViews: raw.videoViewCount || 0,
    videoPlays: raw.videoPlayCount || 0,
    type: raw.type, // "Image" | "Video" | "Sidecar"
    url: raw.url,
    displayUrl: raw.displayUrl,
    timestamp: raw.timestamp, // ISO string
    hashtags: raw.hashtags || [],
    mentions: raw.mentions || [],
    locationName: raw.locationName || null,
    isSponsored: raw.isSponsored || false,
    scrapedAt: new Date().toISOString(),
  };
}

function getYesterdayISO() {
  const d = new Date();
  d.setHours(d.getHours() - 24);
  return d.toISOString();
}

module.exports = { scrapeInstagramPosts, scrapeAccount, normalizePost };
