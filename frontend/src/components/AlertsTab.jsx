// ============================================================
//  components/AlertsTab.jsx  —  Alert history list
// ============================================================

import { fmtNum, timeAgo } from "../utils.js";

export function AlertsTab({ alerts }) {
  if (alerts.length === 0) {
    return (
      <div style={styles.empty}>
        No alerts yet. Viral posts will appear here once detected.
      </div>
    );
  }

  return (
    <div style={styles.list}>
      {alerts.map((alert) => (
        <div key={alert.id} style={styles.row}>
          <div style={styles.dot} />
          <div style={styles.content}>
            <div style={styles.title}>
              🔥 <strong>@{alert.username}</strong> — viral {alert.type} detected
            </div>
            <div style={styles.meta}>
              Score: <strong style={{ color: "#ff9f0a" }}>{Math.round(alert.viral_score)}%</strong>
              {" · "}{fmtNum(alert.likes)} likes
              {" · "}{timeAgo(alert.sent_at)}
              {" · "}{(alert.channels || []).join(", ")}
            </div>
            {alert.caption && (
              <div style={styles.caption}>
                "{alert.caption.slice(0, 70)}{alert.caption.length > 70 ? "…" : ""}"
              </div>
            )}
          </div>
          {alert.url && (
            <a href={alert.url} target="_blank" rel="noopener noreferrer" style={styles.link}>
              View →
            </a>
          )}
        </div>
      ))}
    </div>
  );
}

const styles = {
  empty:   { textAlign: "center", color: "#636366", padding: "60px 0", fontSize: 15 },
  list:    { display: "flex", flexDirection: "column", gap: 10 },
  row:     { background: "#0a0a0a", border: "1px solid #1c1c1e", borderRadius: 12, padding: "14px 16px", display: "flex", gap: 12, alignItems: "flex-start", color: "#fff" },
  dot:     { width: 8, height: 8, borderRadius: "50%", background: "#ff2d55", flexShrink: 0, marginTop: 5, boxShadow: "0 0 6px #ff2d55" },
  content: { flex: 1 },
  title:   { fontSize: 14 },
  meta:    { fontSize: 12, color: "#636366", marginTop: 4 },
  caption: { fontSize: 12, color: "#8e8e93", marginTop: 4, fontStyle: "italic" },
  link:    { fontSize: 13, color: "#0a84ff", textDecoration: "none", whiteSpace: "nowrap" },
};