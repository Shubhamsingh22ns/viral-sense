// ============================================================
//  App.jsx  —  Root component, composes everything together
// ============================================================

import { useState } from "react";
import { useViralData }   from "./hooks/useViralData.js";
import { StatsBar }       from "./components/StatsBar.jsx";
import { PostCard }       from "./components/PostCard.jsx";
import { PostModal }      from "./components/PostModal.jsx";
import { AccountsTab }    from "./components/AccountsTab.jsx";
import { AlertsTab }      from "./components/AlertsTab.jsx";

const TABS    = ["feed", "accounts", "alerts"];
const FILTERS = ["all", "viral", "video", "photo", "carousel"];

export default function App() {
  const {
    stats, posts, accounts, alerts,
    loading, scanning, error, lastRefresh,
    triggerScan, addAccount, removeAccount,
  } = useViralData();

  const [tab,      setTab]      = useState("feed");
  const [filter,   setFilter]   = useState("all");
  const [sortBy,   setSortBy]   = useState("viral_score");
  const [selected, setSelected] = useState(null);

  const filtered = [...posts]
    .filter((p) => {
      if (filter === "viral")    return p.is_viral;
      if (filter === "video")    return p.type === "Video";
      if (filter === "carousel") return p.type === "Sidecar";
      if (filter === "photo")    return p.type === "Image";
      return true;
    })
    .sort((a, b) => (b[sortBy] || 0) - (a[sortBy] || 0));

  if (loading) return (
    <div style={s.loadScreen}>
      <div style={s.loadLogo}>⚡</div>
      <div style={s.loadTitle}>ViralSense</div>
      <div style={s.loadSub}>Connecting to backend…</div>
    </div>
  );

  return (
    <div style={s.root}>
      <header style={s.header}>
        <div style={s.headerLeft}>
          <div style={s.logo}>⚡</div>
          <div>
            <div style={s.logoText}>ViralSense</div>
            <div style={s.logoSub}>Instagram Viral Detector</div>
          </div>
        </div>
        <div style={s.headerRight}>
          {error       && <div style={s.errorBadge}>⚠️ {error}</div>}
          {lastRefresh && <div style={s.lastRefresh}>Updated {new Date(lastRefresh).toLocaleTimeString()}</div>}
          <button onClick={triggerScan} disabled={scanning} style={{ ...s.scanBtn, background: scanning ? "#2c2c2e" : "linear-gradient(135deg,#833ab4,#fd1d1d)" }}>
            {scanning ? "⟳ Scanning…" : "↺ Scan Now"}
          </button>
        </div>
      </header>

      <main style={s.main}>
        <StatsBar stats={stats} />

        <div style={s.tabBar}>
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} style={{ ...s.tab, ...(tab === t ? s.tabActive : {}) }}>
              {t === "feed" ? "🔥 Viral Feed" : t === "accounts" ? "👥 Accounts" : "🔔 Alerts"}
            </button>
          ))}
        </div>

        {tab === "feed" && (
          <>
            <div style={s.filterRow}>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {FILTERS.map((f) => (
                  <button key={f} onClick={() => setFilter(f)} style={{ ...s.filterBtn, ...(filter === f ? s.filterActive : {}) }}>
                    {f === "viral" ? "🔥 " : ""}{f}
                  </button>
                ))}
              </div>
              <select onChange={(e) => setSortBy(e.target.value)} style={s.select}>
                <option value="viral_score">Viral Score</option>
                <option value="likes">Likes</option>
                <option value="eng_rate">Engagement Rate</option>
              </select>
            </div>
            {filtered.length === 0
              ? <div style={s.empty}>No posts yet. Click "Scan Now" to fetch data.</div>
              : <div style={s.postGrid}>{filtered.map((p) => <PostCard key={p.post_id} post={p} onClick={setSelected} />)}</div>
            }
          </>
        )}

        {tab === "accounts" && <AccountsTab accounts={accounts} posts={posts} onAdd={addAccount} onRemove={removeAccount} />}
        {tab === "alerts"   && <AlertsTab alerts={alerts} />}
      </main>

      <PostModal post={selected} onClose={() => setSelected(null)} />

      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #000; font-family: -apple-system, 'Helvetica Neue', sans-serif; }
        ::-webkit-scrollbar { width: 5px; }
        ::-webkit-scrollbar-thumb { background: #3a3a3c; border-radius: 3px; }
      `}</style>
    </div>
  );
}

const s = {
  root:        { background: "#000", minHeight: "100vh", color: "#fff" },
  loadScreen:  { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100vh", gap: 12, background: "#000", color: "#fff" },
  loadLogo:    { fontSize: 48, width: 72, height: 72, borderRadius: 20, background: "linear-gradient(135deg,#833ab4,#fd1d1d,#fcb045)", display: "flex", alignItems: "center", justifyContent: "center" },
  loadTitle:   { fontSize: 28, fontWeight: 700 },
  loadSub:     { fontSize: 14, color: "#636366" },
  header:      { borderBottom: "1px solid #1c1c1e", padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, background: "rgba(0,0,0,0.92)", backdropFilter: "blur(20px)", zIndex: 100 },
  headerLeft:  { display: "flex", alignItems: "center", gap: 12 },
  logo:        { width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#833ab4,#fd1d1d,#fcb045)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 },
  logoText:    { fontWeight: 700, fontSize: 17 },
  logoSub:     { fontSize: 10, color: "#636366", textTransform: "uppercase", letterSpacing: "0.5px" },
  headerRight: { display: "flex", alignItems: "center", gap: 12 },
  errorBadge:  { background: "#ff2d5520", border: "1px solid #ff2d5540", borderRadius: 8, padding: "4px 10px", fontSize: 12, color: "#ff2d55" },
  lastRefresh: { fontSize: 12, color: "#636366" },
  scanBtn:     { border: "none", borderRadius: 10, padding: "8px 16px", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" },
  main:        { maxWidth: 1200, margin: "0 auto", padding: "20px 24px 60px" },
  tabBar:      { display: "flex", gap: 4, marginBottom: 20, background: "#0a0a0a", borderRadius: 12, padding: 4, width: "fit-content", border: "1px solid #1c1c1e" },
  tab:         { padding: "7px 18px", borderRadius: 9, border: "none", cursor: "pointer", background: "transparent", color: "#636366", fontSize: 14, transition: "all 0.2s" },
  tabActive:   { background: "#1c1c1e", color: "#fff", fontWeight: 600 },
  filterRow:   { display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" },
  filterBtn:   { padding: "5px 13px", borderRadius: 20, border: "1px solid #1c1c1e", background: "transparent", color: "#8e8e93", fontSize: 12, cursor: "pointer", textTransform: "capitalize" },
  filterActive:{ borderColor: "#ff2d55", background: "#ff2d5520", color: "#ff2d55" },
  select:      { background: "#1c1c1e", border: "1px solid #2c2c2e", borderRadius: 8, padding: "5px 10px", color: "#fff", fontSize: 13 },
  postGrid:    { display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 12 },
  empty:       { textAlign: "center", color: "#636366", padding: "60px 0", fontSize: 15 },
};
