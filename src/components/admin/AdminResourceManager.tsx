"use client";

import { useEffect, useState } from "react";
import { Plus, Edit3, Trash2, X, Image as ImageIcon } from "lucide-react";
import { MediaPickerModal } from "./MediaPickerModal";

export interface FieldConfig {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "checkbox" | "number" | "image" | "json";
  required?: boolean;
  options?: Array<{ value: string; label: string }>;
  defaultValue?: string | number | boolean;
  colSpan2?: boolean;
  placeholder?: string;
}

export function AdminResourceManager({
  entity,
  title,
  description,
  columns,
  fields,
  relationFetch,
}: {
  entity: string;
  title: string;
  description: string;
  columns: Array<{ key: string; label: string; format?: (row: Record<string, unknown>) => string }>;
  fields: FieldConfig[];
  relationFetch?: { entity: string; fieldKey: string; labelKey: string };
}) {
  const [items, setItems] = useState<Array<Record<string, unknown>>>([]);
  const [relationOptions, setRelationOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [pickerKey, setPickerKey] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/admin/records/${entity}`);
    const data = await res.json();
    setItems(data.items ?? []);
    if (relationFetch) {
      const rRes = await fetch(`/api/admin/records/${relationFetch.entity}`);
      const rData = await rRes.json();
      setRelationOptions(
        (rData.items ?? []).map((r: Record<string, unknown>) => ({
          value: String(r.id),
          label: String(r[relationFetch.labelKey]),
        }))
      );
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entity]);

  function openEdit(row?: Record<string, unknown>) {
    setErr(null);
    if (row) {
      setEditing({ ...row });
      return;
    }
    const blank: Record<string, unknown> = {};
    for (const f of fields) {
      blank[f.key] = f.defaultValue ?? (f.type === "checkbox" ? false : f.type === "number" ? 0 : "");
    }
    setEditing(blank);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setErr(null);
    const id = editing.id ? String(editing.id) : null;
    const url = id ? `/api/admin/records/${entity}/${id}` : `/api/admin/records/${entity}`;
    const res = await fetch(url, {
      method: id ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editing),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not save item.");
      return;
    }
    setEditing(null);
    load();
  }

  async function remove(row: Record<string, unknown>) {
    if (!window.confirm("Delete this record? This action cannot be undone.")) return;
    await fetch(`/api/admin/records/${entity}/${String(row.id)}`, { method: "DELETE" });
    load();
  }

  const inputCls = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs";
  const labelCls = "block text-xs font-semibold text-slate-700";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
        <button onClick={() => openEdit()} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
          <Plus className="h-4 w-4" /> Add New
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase">
              <tr>
                {columns.map((c) => <th key={c.key} className="px-4 py-3">{c.label}</th>)}
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr><td colSpan={columns.length + 1} className="p-8 text-center text-slate-500">No items added yet.</td></tr>
              ) : (
                items.map((row) => (
                  <tr key={String(row.id)} className="hover:bg-slate-50">
                    {columns.map((c) => (
                      <td key={c.key} className="px-4 py-3 text-slate-800 max-w-xs truncate">
                        {c.format ? c.format(row) : String(row[c.key] ?? "—")}
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      <button onClick={() => openEdit(row)} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      <button onClick={() => remove(row)} className="inline-flex items-center rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
          <form onSubmit={save} className="w-full max-w-2xl h-full overflow-y-auto bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">{editing.id ? `Edit ${title}` : `Add to ${title}`}</h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1 text-slate-500"><X className="h-5 w-5" /></button>
            </div>
            {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{err}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {fields.map((f) => {
                const opts = relationFetch?.fieldKey === f.key ? relationOptions : f.options;
                return (
                  <div key={f.key} className={f.colSpan2 || f.type === "textarea" || f.type === "json" ? "sm:col-span-2" : ""}>
                    {f.type === "checkbox" ? (
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 pt-2">
                        <input type="checkbox" checked={Boolean(editing[f.key])} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.checked })} />
                        {f.label}
                      </label>
                    ) : (
                      <>
                        <label className={labelCls}>{f.label}{f.required && " *"}</label>
                        {f.type === "textarea" || f.type === "json" ? (
                          <textarea
                            rows={f.type === "json" ? 4 : 3}
                            required={f.required}
                            placeholder={f.placeholder}
                            value={String(editing[f.key] ?? "")}
                            onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })}
                            className={`${inputCls} ${f.type === "json" ? "font-mono" : ""}`}
                          />
                        ) : f.type === "select" ? (
                          <select required={f.required} value={String(editing[f.key] ?? "")} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} className={inputCls}>
                            <option value="">Select...</option>
                            {opts?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                          </select>
                        ) : f.type === "image" ? (
                          <div className="mt-1 flex gap-2">
                            <input className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs" value={String(editing[f.key] ?? "")} onChange={(e) => setEditing({ ...editing, [f.key]: e.target.value })} />
                            <button type="button" onClick={() => setPickerKey(f.key)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium">
                              <ImageIcon className="h-3.5 w-3.5" /> Library
                            </button>
                          </div>
                        ) : (
                          <input
                            type={f.type === "number" ? "number" : "text"}
                            required={f.required}
                            placeholder={f.placeholder}
                            value={String(editing[f.key] ?? "")}
                            onChange={(e) => setEditing({ ...editing, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })}
                            className={inputCls}
                          />
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white">Save Changes</button>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal open={pickerKey !== null} onClose={() => setPickerKey(null)} onSelect={(url) => pickerKey && editing && setEditing({ ...editing, [pickerKey]: url })} folder={entity} />
    </div>
  );
}
