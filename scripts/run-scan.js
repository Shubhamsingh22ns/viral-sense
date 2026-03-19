#!/usr/bin/env node
// ============================================================
//  scripts/run-scan.js
//  Trigger a one-off scan without starting the full server
//  Usage: node scripts/run-scan.js
// ============================================================

require("dotenv").config({ path: "./backend/.env" });
const db = require("./backend/src/db");
const { runScan } = require("./backend/src/scheduler");

async function main() {
  await db.initDB();
  await runScan();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
