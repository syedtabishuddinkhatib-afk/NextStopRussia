"use client";

import { useEffect, useState } from "react";
import { Upload, X, FileText, Loader2, Check } from "lucide-react";

interface MediaItem {
  id: string;
  title: string;
  originalName: string;
  url: string;
  altText: string;
  isDocument: boolean;
  folder: string;
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  accept = "images",
  folder = "general",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string, alt?: string) => void;
  accept?: "images" | "documents" | "all";
  folder?: string;
}) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/media?type=${accept}`);
      const data = await res.json();
      setItems(data.items ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      fd.append("altText", file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Upload failed");
        return;
      }
      if (data.item) {
        setItems((prev) => [data.item, ...prev]);
        onSelect(data.item.url, data.item.altText);
        onClose();
      }
    } finally {
      setUploading(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-4xl max-h-[85vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">Select or Upload Media</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            <span>{uploading ? "Uploading & optimising..." : "Upload New File"}</span>
            <input
              type="file"
              className="hidden"
              accept={accept === "documents" ? ".pdf" : accept === "images" ? "image/*" : "image/*,.pdf"}
              onChange={handleUpload}
              disabled={uploading}
            />
          </label>
          <p className="text-xs text-slate-500">Images are automatically converted to lightweight WebP.</p>
          {error && <p className="text-xs text-red-600 font-medium w-full">{error}</p>}
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading library...</div>
          ) : items.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No media uploaded yet. Click &ldquo;Upload New File&rdquo; above.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item.url, item.altText);
                    onClose();
                  }}
                  className="group relative flex flex-col rounded-xl border border-slate-200 overflow-hidden text-left hover:border-slate-900 transition-colors"
                >
                  {item.isDocument ? (
                    <div className="flex h-28 items-center justify-center bg-slate-100 text-slate-500">
                      <FileText className="h-8 w-8" />
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.url} alt={item.altText || item.title} className="h-28 w-full object-cover" />
                  )}
                  <div className="p-2 bg-white">
                    <p className="truncate text-[11px] font-medium text-slate-800">{item.title || item.originalName}</p>
                    <p className="text-[10px] text-slate-400">{item.folder}</p>
                  </div>
                  <span className="absolute right-2 top-2 hidden group-hover:flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
