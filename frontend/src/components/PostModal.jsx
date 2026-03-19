// ============================================================
//  components/PostModal.jsx  —  Full post detail overlay
// ============================================================

import { fmtNum, timeAgo, scoreColor } from "../utils.js";

export function PostModal({ post, onClose }) {
  if (!post) return null;

  return (
    <div onClick={onClose} style={styles.overlay}>
      <div onClick={(e) => e.stopPropagation()} style={styles.modal}>

        {/* Header */}
        <div style={styles.header}>
          <div style={styles.userRow}>
            <div style={styles.avatar}>{post.username?.slice(0, 2).toUpperCase()}</div>
            <div>
              <div style={styles.username}>@{post.username}</div>
              <div style={styles.meta}>{post.type} · {timeAgo(post.timestamp)}</div>
            </div>
          </div>
          <button onClick={onClose} style={styles.closeBtn}>×</button>
        </div>

        {post.is_viral && (
          <div style={styles.viralBanner}>
            🔥 VIRAL DETECTED — Score: {Math.round(post.viral_score)}%
          </div>
        )}

        {post.display_url && (
          <img
            src={post.display_url}
            alt=""
            style={styles.image}
            onError={(e) => { e.target.style.display = "none"; }}
          />
        )}

        {post.caption && (
          <div style={styles.caption}>{post.caption}</div>
        )}

        {/* Metrics grid */}
        <div style={styles.metricsGrid}>
          {[
            ["❤️ Likes",    fmtNum(post.likes)],
            ["💬 Comments", fmtNum(post.comments)],
            ["📹 Views",    fmtNum(post.video_views)],
            ["📈 Eng. Rate",(post.eng_rate || 0).toFixed(2) + "%"],
          ].map(([label, value]) => (
            <div key={label} style={styles.metricBox}>
              <div style={styles.metricVal}>{value}</div>
              <div style={styles.metricLbl}>{label}</div>
            </div>
          ))}
        </div>

        {/* Score bar */}
        <div style={{ marginTop: 14 }}>
          <div style={styles.scoreRow}>
            <span style={styles.scoreLbl}>Viral Score</span>
            <span style={{ fontWeight: 700, fontSize: 13, color: scoreColor(post.viral_score) }}>
              {Math.round(post.viral_score)}%
            </span>
          </div>
          <div style={styles.track}>
            <div style={{ ...styles.fill, width: `${post.viral_score}%`, background: scoreColor(post.viral_score) }} />
          </div>
        </div>

        {/* CTA */}
        {post.url && (
          <a href={post.url} target="_blank" rel="noopener noreferrer" style={styles.cta}>
            View on Instagram →
          </a>
        )}
      </div>
    </div>
  );
}

const styles = {
  overlay:     { position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 },
  modal:       { background: "#0a0a0a", border: "1px solid #2c2c2e", borderRadius: 20, padding: 24, width: "100%", maxWidth: 460, maxHeight: "90vh", overflowY: "auto", color: "#fff" },
  header:      { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 },
  userRow:     { display: "flex", gap: 12, alignItems: "center" },
  avatar:      { width: 44, height: 44, borderRadius: "50%", background: "linear-gradient(135deg,#833ab4,#fd1d1d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700 },
  username:    { fontWeight: 700, fontSize: 16 },
  meta:        { fontSize: 12, color: "#636366" },
  closeBtn:    { background: "#1c1c1e", border: "none", borderRadius: "50%", width: 32, height: 32, color: "#fff", cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center" },
  viralBanner: { background: "#ff2d5520", border: "1px solid #ff2d5540", borderRadius: 10, padding: "8px 14px", marginBottom: 12, fontSize: 13, color: "#ff2d55", fontWeight: 600 },
  image:       { width: "100%", borderRadius: 10, marginBottom: 12, maxHeight: 300, objectFit: "cover", display: "block" },
  caption:     { fontSize: 14, color: "#aeaeb2", marginBottom: 16 },
  metricsGrid: { display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 8 },
  metricBox:   { background: "#1c1c1e", borderRadius: 10, padding: "12px 14px" },
  metricVal:   { fontSize: 18, fontWeight: 700 },
  metricLbl:   { fontSize: 11, color: "#636366", marginTop: 3 },
  scoreRow:    { display: "flex", justifyContent: "space-between", marginBottom: 6 },
  scoreLbl:    { fontSize: 13, color: "#8e8e93" },
  track:       { background: "#1c1c1e", borderRadius: 4, height: 5, overflow: "hidden" },
  fill:        { height: "100%", borderRadius: 4, transition: "width 0.8s ease" },
  cta:         { display: "block", marginTop: 16, background: "linear-gradient(135deg,#833ab4,#fd1d1d)", color: "#fff", textAlign: "center", padding: "12px", borderRadius: 10, fontWeight: 700, textDecoration: "none" },
};