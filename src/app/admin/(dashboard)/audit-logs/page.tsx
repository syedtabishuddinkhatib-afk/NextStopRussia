"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";

interface LogRow {
  id: string;
  action: string;
  entityType: string;
  summary: string;
  ipAddress: string | null;
  createdAt: string;
  user: { name: string; email: string } | null;
}

export default function AuditLogsAdminPage() {
  const [items, setItems] = useState<LogRow[]>([]);
  const [q, setQ] = useState("");

  async function load() {
    const res = await fetch(`/api/admin/audit-logs${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
    const data = await res.json();
    setItems(data.items ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Activity &amp; Audit Logs</h1>
        <p className="text-sm text-slate-500">Chronological trail of logins, branding updates, page edits, catalogue changes, and enquiry updates.</p>
      </div>

      <div className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="Search logs..." className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-xs" />
        </div>
        <button onClick={load} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">Search</button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((l) => (
                <tr key={l.id}>
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{new Date(l.createdAt).toLocaleString("en-GB")}</td>
                  <td className="px-4 py-3 text-slate-700">{l.user?.name || "System"}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{l.action}</td>
                  <td className="px-4 py-3 text-slate-900">{l.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
