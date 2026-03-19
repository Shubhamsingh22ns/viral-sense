// ============================================================
//  utils.js  —  Shared helpers used across components
// ============================================================

export const fmtNum = (n) => {
  if (!n) return "0";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return String(n);
};

export const timeAgo = (iso) => {
  if (!iso) return "";
  const hrs = (Date.now() - new Date(iso).getTime()) / 3_600_000;
  if (hrs < 1) return `${Math.floor(hrs * 60)}m ago`;
  if (hrs < 24) return `${Math.floor(hrs)}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

export const scoreColor = (score) =>
  score >= 70 ? "#ff2d55" : score >= 45 ? "#ff9f0a" : "#30d158";
