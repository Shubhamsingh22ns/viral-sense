// ============================================================
//  components/PostCard.jsx  —  Single post card in the feed
// ============================================================

import { fmtNum, timeAgo, scoreColor } from "../utils.js";

export function PostCard({ post, onClick }) {
  return (
    <div
      onClick={() => onClick(post)}
      style={{ ...styles.card, ...(post.is_viral ? styles.viralCard : {}) }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = "none"; }}
    >
      {post.is_viral && <div style={styles.viralBadge}>🔥 VIRAL</div>}

      {post.display_url && (
        <img
          src={post.display_url}
          alt=""
          style={styles.thumb}
          onError={(e) => { e.target.style.display = "none"; }}
        />
      )}

      <div style={styles.body}>
        <div style={styles.userRow}>
          <div style={styles.avatar}>{post.username?.slice(0, 2).toUpperCase()}</div>
          <div>
            <div style={styles.username}>@{post.username}</div>
            <div style={styles.meta}>{post.type} · {timeAgo(post.timestamp)}</div>
          </div>
        </div>

        {post.caption && (
          <div style={styles.caption}>
            {post.caption.slice(0, 80)}{post.caption.length > 80 ? "…" : ""}
          </div>
        )}

        <div style={styles.metrics}>
          <Metric label="❤️ likes"   value={fmtNum(post.likes)} />
          <Metric label="💬 cmts"    value={fmtNum(post.comments)} />
          <Metric label="📈 eng"     value={(post.eng_rate || 0).toFixed(1) + "%"} />
        </div>

        <div style={{ marginTop: 10 }}>
          <div style={styles.scoreHeader}>
            <span style={styles.scoreLbl}>Viral Score</span>
            <span style={{ ...styles.scoreVal, color: scoreColor(post.viral_score) }}>
              {Math.round(post.viral_score || 0)}%
            </span>
          </div>
          <div style={styles.track}>
            <div style={{
              ...styles.fill,
              width: `${post.viral_score || 0}%`,
              background: scoreColor(post.viral_score),
            }} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }) {
  return (
    <div style={styles.metric}>
      <span style={styles.metricVal}>{value}</span>
      <span style={styles.metricLbl}>{label}</span>
    </div>
  );
}

const styles = {
  card:        { background: "#0a0a0a", border: "1px solid #1c1c1e", borderRadius: 16, overflow: "hidden", cursor: "pointer", transition: "all 0.2s", position: "relative" },
  viralCard:   { border: "1px solid #ff2d5540", boxShadow: "0 0 20px #ff2d5510" },
  viralBadge:  { position: "absolute", top: 10, right: 10, background: "#ff2d55", borderRadius: 8, padding: "3px 9px", fontSize: 11, fontWeight: 700, zIndex: 2, color: "#fff" },
  thumb:       { width: "100%", height: 160, objectFit: "cover", display: "block" },
  body:        { padding: "12px 14px" },
  userRow:     { display: "flex", alignItems: "center", gap: 10, marginBottom: 8 },
  avatar:      { width: 34, height: 34, borderRadius: "50%", background: "linear-gradient(135deg,#833ab4,#fd1d1d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0, color: "#fff" },
  username:    { fontWeight: 600, fontSize: 14, color: "#fff" },
  meta:        { fontSize: 11, color: "#636366" },
  caption:     { fontSize: 12, color: "#8e8e93", marginBottom: 10 },
  metrics:     { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 6 },
  metric:      { background: "#1c1c1e", borderRadius: 7, padding: "7px 8px", textAlign: "center" },
  metricVal:   { display: "block", fontSize: 14, fontWeight: 700, color: "#fff" },
  metricLbl:   { display: "block", fontSize: 10, color: "#636366", marginTop: 1 },
  scoreHeader: { display: "flex", justifyContent: "space-between", marginBottom: 4 },
  scoreLbl:    { fontSize: 11, color: "#8e8e93" },
  scoreVal:    { fontSize: 11, fontWeight: 700 },
  track:       { background: "#1c1c1e", borderRadius: 4, height: 5, overflow: "hidden" },
  fill:        { height: "100%", borderRadius: 4, transition: "width 0.8s ease" },
};
