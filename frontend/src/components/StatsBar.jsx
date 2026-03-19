// ============================================================
//  components/StatsBar.jsx  —  Top summary stats row
// ============================================================

export function StatsBar({ stats }) {
  if (!stats) return null;

  const cards = [
    { icon: "👥", label: "Tracked Accounts", value: stats.trackedAccounts, color: "#0a84ff" },
    { icon: "📸", label: "Posts (24h)",       value: stats.postsLast24h,    color: "#30d158" },
    { icon: "🔥", label: "Viral Detected",    value: stats.viralDetected,   color: "#ff2d55" },
    { icon: "📊", label: "Avg Score",         value: stats.avgViralScore + "%", color: "#ff9f0a" },
  ];

  return (
    <div style={styles.grid}>
      {cards.map((c) => (
        <div key={c.label} style={styles.card}>
          <div style={styles.icon}>{c.icon}</div>
          <div style={{ ...styles.value, color: c.color }}>{c.value}</div>
          <div style={styles.label}>{c.label}</div>
        </div>
      ))}
    </div>
  );
}

const styles = {
  grid:  { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 12, marginBottom: 20 },
  card:  { background: "#0a0a0a", border: "1px solid #1c1c1e", borderRadius: 16, padding: "16px 20px" },
  icon:  { fontSize: 22, marginBottom: 8 },
  value: { fontSize: 26, fontWeight: 700, letterSpacing: "-0.5px" },
  label: { fontSize: 11, color: "#636366", marginTop: 2 },
};
