// ============================================================
//  components/AccountsTab.jsx  —  Manage tracked accounts
// ============================================================

import { useState } from "react";
import { fmtNum } from "../utils.js";

export function AccountsTab({ accounts, posts, onAdd, onRemove }) {
  const [input, setInput] = useState("");

  const handleAdd = async () => {
    if (!input.trim()) return;
    await onAdd(input);
    setInput("");
  };

  return (
    <div>
      {/* Add account input */}
      <div style={styles.addRow}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="Enter Instagram username (e.g. cristiano)"
          style={styles.input}
        />
        <button onClick={handleAdd} style={styles.addBtn}>+ Add Account</button>
      </div>

      <div style={styles.hint}>
        💡 Tip: You can also add 100 accounts at once via <code style={styles.code}>POST /api/accounts</code>
      </div>

      {/* Account cards */}
      <div style={styles.grid}>
        {accounts.map((acc) => {
          const accPosts = posts.filter((p) => p.username === acc.username);
          const accViral = accPosts.filter((p) => p.is_viral).length;

          return (
            <div key={acc.username} style={styles.card}>
              <div style={styles.cardHeader}>
                <div style={styles.cardUser}>
                  <div style={styles.avatar}>{acc.username.slice(0, 2).toUpperCase()}</div>
                  <div>
                    <div style={styles.username}>@{acc.username}</div>
                    {acc.followers > 0 && (
                      <div style={styles.followers}>{fmtNum(acc.followers)} followers</div>
                    )}
                  </div>
                </div>
                <button onClick={() => onRemove(acc.username)} style={styles.removeBtn}>×</button>
              </div>

              <div style={styles.stats}>
                <div style={styles.stat}>
                  <div style={styles.statVal}>{accPosts.length}</div>
                  <div style={styles.statLbl}>Posts (24h)</div>
                </div>
                <div style={{ ...styles.stat, ...(accViral > 0 ? styles.statViral : {}) }}>
                  <div style={{ ...styles.statVal, color: accViral > 0 ? "#ff2d55" : "#fff" }}>{accViral}</div>
                  <div style={styles.statLbl}>Viral</div>
                </div>
              </div>

              <div style={styles.activeRow}>● Tracking active</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const styles = {
  addRow:    { display: "flex", gap: 10, marginBottom: 10 },
  input:     { flex: 1, background: "#1c1c1e", border: "1px solid #2c2c2e", borderRadius: 10, padding: "10px 16px", color: "#fff", fontSize: 14, outline: "none" },
  addBtn:    { background: "linear-gradient(135deg,#833ab4,#fd1d1d)", border: "none", borderRadius: 10, padding: "10px 20px", color: "#fff", fontSize: 14, fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  hint:      { fontSize: 12, color: "#636366", marginBottom: 20 },
  code:      { background: "#1c1c1e", padding: "1px 6px", borderRadius: 4 },
  grid:      { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: 10 },
  card:      { background: "#0a0a0a", border: "1px solid #1c1c1e", borderRadius: 14, padding: 14, color: "#fff" },
  cardHeader:{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  cardUser:  { display: "flex", alignItems: "center", gap: 10 },
  avatar:    { width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(135deg,#833ab4,#fd1d1d)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 },
  username:  { fontWeight: 700, fontSize: 14 },
  followers: { fontSize: 11, color: "#636366" },
  removeBtn: { background: "#1c1c1e", border: "none", borderRadius: "50%", width: 24, height: 24, color: "#8e8e93", cursor: "pointer", fontSize: 14 },
  stats:     { display: "flex", gap: 8, marginBottom: 8 },
  stat:      { flex: 1, background: "#1c1c1e", borderRadius: 8, padding: "8px 10px", textAlign: "center" },
  statViral: { background: "#ff2d5515", border: "1px solid #ff2d5530" },
  statVal:   { fontSize: 18, fontWeight: 700 },
  statLbl:   { fontSize: 10, color: "#636366", marginTop: 1 },
  activeRow: { fontSize: 10, color: "#30d158" },
};