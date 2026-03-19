// ============================================================
//  api/index.js  —  All backend API calls in one place
// ============================================================

const BASE = import.meta.env.VITE_API_URL || "http://localhost:3001";

async function req(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
  return res.json();
}

// ── Stats ────────────────────────────────────────────────────
export const getStats = () => req("/api/stats");

// ── Posts ────────────────────────────────────────────────────
export const getPosts = (params = {}) => {
  const q = new URLSearchParams(params).toString();
  return req(`/api/posts?${q}`);
};
export const getViralPosts = (hours = 24) =>
  req(`/api/posts?hours=${hours}&viral=true`);

// ── Accounts ─────────────────────────────────────────────────
export const getAccounts = () => req("/api/accounts");
export const addAccounts = (usernames) =>
  req("/api/accounts", { method: "POST", body: JSON.stringify({ usernames }) });
export const removeAccount = (username) =>
  req(`/api/accounts/${username}`, { method: "DELETE" });

// ── Scan ─────────────────────────────────────────────────────
export const triggerScan = () => req("/api/scan", { method: "POST" });
export const scanSingleAccount = (username) =>
  req("/api/scan/account", {
    method: "POST",
    body: JSON.stringify({ username }),
  });

// ── Alerts ───────────────────────────────────────────────────
export const getAlerts = (limit = 50) => req(`/api/alerts?limit=${limit}`);
