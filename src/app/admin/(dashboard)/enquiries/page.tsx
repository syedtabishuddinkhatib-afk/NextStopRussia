"use client";

import { useEffect, useState } from "react";
import { Download, Search, X, Send, Trash2, Paperclip } from "lucide-react";
import { ENQUIRY_CATEGORIES, ENQUIRY_STATUSES, getEnquiryCategoryLabel, getEnquiryStatusMeta } from "@/lib/constants";

interface EnquiryRow {
  id: string;
  referenceCode: string;
  category: string;
  status: string;
  fullName: string;
  companyName: string | null;
  email: string;
  phone: string | null;
  country: string | null;
  subject: string | null;
  message: string | null;
  payloadJson: string;
  attachmentPath?: string | null;
  attachmentName?: string | null;
  followUpDate: string | null;
  assignedToId: string | null;
  assignedTo: { id: string; name: string; email: string } | null;
  createdAt: string;
}

interface EnquiryDetail extends EnquiryRow {
  notes: Array<{ id: string; content: string; createdAt: string; user: { name: string } | null }>;
}

export default function EnquiriesAdminPage() {
  const [items, setItems] = useState<EnquiryRow[]>([]);
  const [staff, setStaff] = useState<Array<{ id: string; name: string; email: string }>>([]);
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<EnquiryDetail | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    if (status !== "all") params.set("status", status);
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/admin/enquiries?${params.toString()}`);
    const data = await res.json();
    setItems(data.items ?? []);
    setStaff(data.users ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, status]);

  async function openDetail(id: string) {
    const res = await fetch(`/api/admin/enquiries/${id}`);
    const data = await res.json();
    if (data.item) setSelected(data.item);
  }

  async function updateEnquiry(patch: Record<string, unknown>) {
    if (!selected) return;
    const res = await fetch(`/api/admin/enquiries/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setNote("");
      await openDetail(selected.id);
      await load();
    }
  }

  async function removeEnquiry(id: string) {
    if (!window.confirm("Permanently delete this enquiry record?")) return;
    const res = await fetch(`/api/admin/enquiries/${id}`, { method: "DELETE" });
    if (res.ok) {
      setSelected(null);
      load();
    }
  }

  const exportUrl = `/api/admin/enquiries/export?category=${encodeURIComponent(category)}&status=${encodeURIComponent(status)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Enquiry Management</h1>
          <p className="text-sm text-slate-500">Filter, assign, annotate, update statuses, and export enquiries across all business verticals.</p>
        </div>
        <a
          href={exportUrl}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" /> Export CSV
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && load()}
            placeholder="Search name, company, email, ref..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
          <option value="all">All Categories</option>
          {ENQUIRY_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
          <option value="all">All Statuses</option>
          {ENQUIRY_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <button onClick={load} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">Filter</button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-500">Loading enquiries...</p>
        ) : items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No matching enquiries found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Reference</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Assigned</th>
                  <th className="px-4 py-3">Received</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((e) => {
                  const st = getEnquiryStatusMeta(e.status);
                  return (
                    <tr key={e.id} onClick={() => openDetail(e.id)} className="hover:bg-slate-50 cursor-pointer">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">{e.referenceCode}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{e.fullName}</div>
                        <div className="text-slate-500">{e.companyName || e.email}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{getEnquiryCategoryLabel(e.category)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${st.badgeClass}`}>{st.label}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{e.assignedTo?.name || "Unassigned"}</td>
                      <td className="px-4 py-3 text-slate-500">{new Date(e.createdAt).toLocaleString("en-GB")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
          <div className="w-full max-w-xl h-full overflow-y-auto bg-white p-6 shadow-2xl space-y-6">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="font-mono text-xs text-slate-500">{selected.referenceCode}</p>
                <h2 className="text-lg font-bold text-slate-900">{selected.fullName}</h2>
                <p className="text-xs text-slate-600">{getEnquiryCategoryLabel(selected.category)}</p>
              </div>
              <button onClick={() => setSelected(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><strong className="text-slate-500 block">Email</strong>{selected.email}</div>
              <div><strong className="text-slate-500 block">Phone</strong>{selected.phone || "—"}</div>
              <div><strong className="text-slate-500 block">Company</strong>{selected.companyName || "—"}</div>
              <div><strong className="text-slate-500 block">Country</strong>{selected.country || "—"}</div>
            </div>

            {selected.payloadJson && selected.payloadJson !== "{}" && (
              <div className="rounded-xl bg-slate-50 p-4 text-xs space-y-1.5 border border-slate-200">
                <p className="font-semibold text-slate-700 mb-2">Specific Enquiry Details</p>
                {Object.entries(JSON.parse(selected.payloadJson) as Record<string, string>).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <span className="text-slate-500 capitalize">{k}</span>
                    <span className="font-medium text-slate-900 text-right">{v}</span>
                  </div>
                ))}
              </div>
            )}

            {selected.message && (
              <div className="text-sm text-slate-700 whitespace-pre-line rounded-xl border border-slate-200 p-4">
                <strong className="block text-xs text-slate-500 uppercase mb-1">Message</strong>
                {selected.message}
              </div>
            )}

            {selected.attachmentPath && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Paperclip className="h-4 w-4 text-blue-700 shrink-0" />
                  <span className="truncate font-medium text-blue-900">
                    {selected.attachmentName || selected.attachmentPath}
                  </span>
                </div>
                <a
                  href={`/api/admin/enquiries/attachment/${encodeURIComponent(selected.attachmentPath)}`}
                  className="shrink-0 rounded-lg bg-blue-700 px-3 py-1.5 font-semibold text-white hover:bg-blue-800"
                >
                  Download
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Status</label>
                <select value={selected.status} onChange={(e) => updateEnquiry({ status: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                  {ENQUIRY_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Assign To</label>
                <select value={selected.assignedToId || ""} onChange={(e) => updateEnquiry({ assignedToId: e.target.value || null })} className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs">
                  <option value="">Unassigned</option>
                  {staff.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Follow-up Date</label>
                <input
                  type="date"
                  value={selected.followUpDate ? selected.followUpDate.slice(0, 10) : ""}
                  onChange={(e) => updateEnquiry({ followUpDate: e.target.value || null })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-200 pt-4">
              <h3 className="text-sm font-bold text-slate-900">Internal Notes</h3>
              <div className="flex gap-2">
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add internal note..." className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                <button type="button" onClick={() => note.trim() && updateEnquiry({ note })} className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white">
                  <Send className="h-3.5 w-3.5" /> Add
                </button>
              </div>
              <div className="space-y-2">
                {selected.notes.map((n) => (
                  <div key={n.id} className="rounded-lg bg-slate-50 p-3 text-xs">
                    <p className="text-slate-800">{n.content}</p>
                    <p className="mt-1 text-[10px] text-slate-500">{n.user?.name || "Staff"} · {new Date(n.createdAt).toLocaleString("en-GB")}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <button type="button" onClick={() => removeEnquiry(selected.id)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50">
                <Trash2 className="h-3.5 w-3.5" /> Delete Enquiry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
