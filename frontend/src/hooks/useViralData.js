// ============================================================
//  hooks/useViralData.js  —  All data fetching in one hook
// ============================================================

import { useState, useEffect, useCallback } from "react";
import * as api from "../api/index.js";

const REFRESH_INTERVAL = 60_000; // 60 seconds

export function useViralData() {
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);
  const [lastRefresh, setLastRefresh] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [s, p, a, al] = await Promise.all([
        api.getStats(),
        api.getPosts({ hours: 24, limit: 200 }),
        api.getAccounts(),
        api.getAlerts(30),
      ]);
      setStats(s);
      setPosts(p);
      setAccounts(a);
      setAlerts(al);
      setError(null);
      setLastRefresh(new Date());
    } catch (e) {
      setError("Cannot reach backend — is the server running on port 3001?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const timer = setInterval(fetchAll, REFRESH_INTERVAL);
    return () => clearInterval(timer);
  }, [fetchAll]);

  const triggerScan = async () => {
    setScanning(true);
    try {
      await api.triggerScan();
      // Give the backend a few seconds to start, then refresh
      setTimeout(async () => {
        await fetchAll();
        setScanning(false);
      }, 5000);
    } catch {
      setScanning(false);
    }
  };

  const addAccount = async (username) => {
    const u = username.trim().toLowerCase().replace("@", "");
    if (!u) return;
    await api.addAccounts([u]);
    await fetchAll();
  };

  const removeAccount = async (username) => {
    await api.removeAccount(username);
    await fetchAll();
  };

  return {
    stats,
    posts,
    accounts,
    alerts,
    loading,
    scanning,
    error,
    lastRefresh,
    triggerScan,
    addAccount,
    removeAccount,
    refresh: fetchAll,
  };
}
