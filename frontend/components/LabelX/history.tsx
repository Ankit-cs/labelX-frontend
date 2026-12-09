"use client";

import { useCallback, useEffect, useState } from "react";

export function HistoryPage() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(() => {
    setLoading(true);
    fetch("/api/history", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        setHistory(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch((e) => {
        console.warn("Could not load history:", e);
        setHistory([]);
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleExport = (sessionId: string) => {
    const baseUrl = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
    window.location.href = `${baseUrl}/export/${sessionId}?format=csv`;
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">Audit Log</h1>
          <p className="text-inksoft text-sm">Your previous ingredient scan sessions and compliance reports.</p>
        </div>
        <button
          type="button"
          onClick={loadHistory}
          className="px-3.5 py-1.5 border border-line rounded-md text-xs font-medium text-ink hover:bg-line/20 transition-colors"
        >
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="text-inksoft text-sm">Loading audit log...</p>
      ) : history.length === 0 ? (
        <p className="text-inksoft text-sm">No scan history found. Run a label scan in Molecular Scanner to log it here.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {history.map((h, i) => (
            <div key={h.id || i} className="flex items-center justify-between p-4 border border-line rounded-lg bg-surface">
              <div>
                <p className="font-mono text-sm text-ink font-semibold">{h.id}</p>
                <p className="text-xs text-inksoft mt-1">
                  {h.created_at ? new Date(h.created_at).toLocaleString() : "Recent scan"}
                </p>
              </div>
              <button
                onClick={() => handleExport(h.id)}
                className="px-4 py-1.5 border border-line rounded-md text-sm text-ink hover:bg-line/20 transition-colors"
              >
                Export CSV
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
