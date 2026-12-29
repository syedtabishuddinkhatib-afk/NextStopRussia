"use client";

import { useEffect, useState } from "react";
import { Upload, Trash2, Copy, FileText, Loader2, CheckCircle2 } from "lucide-react";

interface Asset {
  id: string;
  title: string;
  originalName: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  altText: string;
  folder: string;
  isDocument: boolean;
  createdAt: string;
}

export default function MediaLibraryAdminPage() {
  const [items, setItems] = useState<Asset[]>([]);
  const [folder, setFolder] = useState("general");
  const [altText, setAltText] = useState("");
  const [filterFolder, setFilterFolder] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    const res = await fetch(`/api/admin/media?folder=${filterFolder}`);
    const data = await res.json();
    setItems(data.items ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterFolder]);

  async function uploadFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      fd.append("altText", altText || file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Upload failed");
        return;
      }
      setAltText("");
      setNotice(`Uploaded and optimised "${data.item.originalName}".`);
      load();
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function removeAsset(asset: Asset) {
    if (!window.confirm(`Delete "${asset.title}"? Pages still linking to it will show a fallback.`)) return;
    await fetch(`/api/admin/media/${asset.id}`, { method: "DELETE" });
    load();
  }

  function copyUrl(url: string) {
    navigator.clipboard.writeText(url);
    setNotice(`Copied URL: ${url}`);
    setTimeout(() => setNotice(null), 2500);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Media Library</h1>
        <p className="text-sm text-slate-500">Upload images (auto-converted to WebP) and approved PDF documents for reuse across the website.</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-end gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700">Target Folder</label>
          <select value={folder} onChange={(e) => setFolder(e.target.value)} className="mt-1 rounded-lg border border-slate-300 px-3 py-2 text-xs">
            <option value="general">general</option>
            <option value="branding">branding</option>
            <option value="pages">pages</option>
            <option value="universities">universities</option>
            <option value="travel">travel</option>
            <option value="workforce">workforce</option>
            <option value="products">products</option>
            <option value="documents">documents</option>
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-semibold text-slate-700">Alt Text (SEO / Accessibility)</label>
          <input value={altText} onChange={(e) => setAltText(e.target.value)} placeholder="Describe the image" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          <span>{uploading ? "Optimising..." : "Upload File"}</span>
          <input type="file" className="hidden" accept="image/*,.pdf" onChange={uploadFile} disabled={uploading} />
        </label>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {["all", "general", "branding", "pages", "universities", "travel", "workforce", "products", "documents"].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilterFolder(f)}
            className={`rounded-full border px-3 py-1 text-xs font-medium capitalize ${filterFolder === f ? "bg-slate-900 border-slate-900 text-white" : "border-slate-300 bg-white text-slate-700"}`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {items.map((asset) => (
          <div key={asset.id} className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col">
            {asset.isDocument ? (
              <div className="flex h-36 items-center justify-center bg-slate-100 text-slate-500">
                <FileText className="h-10 w-10" />
              </div>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={asset.url} alt={asset.altText || asset.title} className="h-36 w-full object-cover" />
            )}
            <div className="p-3 flex-1 flex flex-col">
              <p className="truncate text-xs font-semibold text-slate-900">{asset.title}</p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                {asset.folder} · {(asset.sizeBytes / 1024).toFixed(1)} KB
              </p>
              <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100">
                <button type="button" onClick={() => copyUrl(asset.url)} className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-slate-900">
                  <Copy className="h-3 w-3" /> Copy URL
                </button>
                <button type="button" onClick={() => removeAsset(asset)} className="text-red-500 hover:text-red-700" title="Delete">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
