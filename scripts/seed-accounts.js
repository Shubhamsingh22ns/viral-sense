#!/usr/bin/env node
// ============================================================
//  scripts/seed-accounts.js
//  Run once to bulk-add your 100 target influencer accounts
//  Usage: node scripts/seed-accounts.js
// ============================================================

require("dotenv").config({ path: "./backend/.env" });
const db = require("./backend/src/db");

// ── Add your 100 accounts here ────────────────────────────
const ACCOUNTS = [
  // Mega influencers
  "cristiano",
  "kyliejenner",
  "selenagomez",
  "therock",
  "arianagrande",
  "beyonce",
  "kimkardashian",
  "leomessi",
  "natgeo",
  "nike",
  "nasa",
  "9gag",

  // Add more below...
  // "username1",
  // "username2",
];

async function seed() {
  await db.initDB();
  console.log(`Seeding ${ACCOUNTS.length} accounts...`);

  for (const username of ACCOUNTS) {
    await db.addAccount(username.toLowerCase().trim());
    console.log(`  ✓ @${username}`);
  }

  console.log(`\nDone! ${ACCOUNTS.length} accounts added.`);
  process.exit(0);
}

seed().catch((e) => {
  console.error(e);
  process.exit(1);
});
