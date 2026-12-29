"use client";

import { useEffect, useState } from "react";
import { Plus, Edit3, Trash2, X, ExternalLink, Image as ImageIcon, Tag } from "lucide-react";
import { PRODUCT_DOMAIN_META, type ProductDomain } from "@/lib/constants";
import { MediaPickerModal } from "./MediaPickerModal";

interface Category {
  id: string;
  name: string;
  slug: string;
  _count?: { products: number };
}

interface Product {
  id: string;
  name: string;
  slug: string;
  brandName: string | null;
  genericName: string | null;
  categoryId: string | null;
  category: Category | null;
  shortDescription: string;
  description: string;
  composition: string | null;
  dosageForm: string | null;
  strength: string | null;
  packagingInfo: string | null;
  manufacturer: string | null;
  sourcingInfo: string | null;
  regulatoryInfo: string | null;
  marketsServed: string | null;
  coverImageUrl: string | null;
  status: string;
  isFeatured: boolean;
  sortOrder: number;
  seoTitle: string | null;
  seoDescription: string | null;
}

const EMPTY_FORM = {
  id: "",
  name: "",
  slug: "",
  brandName: "",
  genericName: "",
  categoryId: "",
  shortDescription: "",
  description: "",
  composition: "",
  dosageForm: "",
  strength: "",
  packagingInfo: "",
  manufacturer: "",
  sourcingInfo: "",
  regulatoryInfo: "",
  marketsServed: "",
  coverImageUrl: "",
  status: "published",
  isFeatured: false,
  sortOrder: 0,
  seoTitle: "",
  seoDescription: "",
};

export function ProductDomainManager({ domain }: { domain: ProductDomain }) {
  const meta = PRODUCT_DOMAIN_META[domain];
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<typeof EMPTY_FORM | null>(null);
  const [newCatName, setNewCatName] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const [prodRes, catRes] = await Promise.all([
      fetch(`/api/admin/products?domain=${domain}`),
      fetch(`/api/admin/product-categories?domain=${domain}`),
    ]);
    const prodData = await prodRes.json();
    const catData = await catRes.json();
    setProducts(prodData.items ?? []);
    setCategories(catData.items ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [domain]);

  function openEdit(p?: Product) {
    setErr(null);
    if (!p) {
      setEditing({ ...EMPTY_FORM });
      return;
    }
    setEditing({
      id: p.id,
      name: p.name,
      slug: p.slug,
      brandName: p.brandName || "",
      genericName: p.genericName || "",
      categoryId: p.categoryId || "",
      shortDescription: p.shortDescription,
      description: p.description,
      composition: p.composition || "",
      dosageForm: p.dosageForm || "",
      strength: p.strength || "",
      packagingInfo: p.packagingInfo || "",
      manufacturer: p.manufacturer || "",
      sourcingInfo: p.sourcingInfo || "",
      regulatoryInfo: p.regulatoryInfo || "",
      marketsServed: p.marketsServed || "",
      coverImageUrl: p.coverImageUrl || "",
      status: p.status,
      isFeatured: p.isFeatured,
      sortOrder: p.sortOrder,
      seoTitle: p.seoTitle || "",
      seoDescription: p.seoDescription || "",
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setErr(null);
    const isNew = !editing.id;
    const url = isNew ? "/api/admin/products" : `/api/admin/products/${editing.id}`;
    const res = await fetch(url, {
      method: isNew ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...editing, domain }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not save product.");
      return;
    }
    setEditing(null);
    load();
  }

  async function remove(p: Product) {
    if (!window.confirm(`Delete "${p.name}" from ${meta.label}?`)) return;
    await fetch(`/api/admin/products/${p.id}`, { method: "DELETE" });
    load();
  }

  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    const res = await fetch("/api/admin/product-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ domain, name: newCatName.trim() }),
    });
    if (res.ok) {
      setNewCatName("");
      load();
    }
  }

  const inputCls = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs";
  const labelCls = "block text-xs font-semibold text-slate-700";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{meta.label} Management</h1>
          <p className="text-sm text-slate-500">Adding or editing products updates the public catalogue, category filters, search, and detail pages automatically.</p>
        </div>
        <div className="flex gap-2">
          <a href={meta.basePath} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700">
            <ExternalLink className="h-3.5 w-3.5" /> View Catalogue
          </a>
          <button onClick={() => openEdit()} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Category Manager Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700"><Tag className="h-3.5 w-3.5" /> Categories:</span>
        {categories.map((c) => (
          <span key={c.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700">
            {c.name} ({c._count?.products ?? 0})
          </span>
        ))}
        <form onSubmit={addCategory} className="flex gap-2 ml-auto">
          <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category name" className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
          <button type="submit" className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100">Add</button>
        </form>
      </div>

      {/* Products Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Product</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Featured</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      {p.coverImageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.coverImageUrl} alt="" className="h-10 w-10 rounded-lg object-cover border border-slate-200" />
                      ) : (
                        <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 text-[10px]">No img</div>
                      )}
                      <div>
                        <p className="font-semibold text-slate-900">{p.name}</p>
                        <p className="text-slate-500 font-mono text-[10px]">{meta.basePath}/{p.slug}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{p.category?.name || "Uncategorised"}</td>
                  <td className="px-4 py-3">{p.isFeatured ? <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Featured</span> : "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${p.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right space-x-2 whitespace-nowrap">
                    <button onClick={() => openEdit(p)} className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                    <a href={`${meta.basePath}/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-md border border-slate-300 p-1.5 text-slate-600 hover:bg-slate-50" title="View">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <button onClick={() => remove(p)} className="inline-flex items-center rounded-md border border-red-200 p-1.5 text-red-600 hover:bg-red-50" title="Delete">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
          <form onSubmit={save} className="w-full max-w-2xl h-full overflow-y-auto bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">{editing.id ? "Edit Product" : "Add New Product"}</h2>
              <button type="button" onClick={() => setEditing(null)} className="p-1 text-slate-500"><X className="h-5 w-5" /></button>
            </div>
            {err && <p className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{err}</p>}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className={labelCls}>Product Name *</label><input required className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div><label className={labelCls}>URL Slug (auto if blank)</label><input className={inputCls} value={editing.slug} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} /></div>
              <div><label className={labelCls}>Brand Name</label><input className={inputCls} value={editing.brandName} onChange={(e) => setEditing({ ...editing, brandName: e.target.value })} /></div>
              <div><label className={labelCls}>Generic Name</label><input className={inputCls} value={editing.genericName} onChange={(e) => setEditing({ ...editing, genericName: e.target.value })} /></div>
              <div>
                <label className={labelCls}>Category</label>
                <select className={inputCls} value={editing.categoryId} onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}>
                  <option value="">Uncategorised</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Visibility Status</label>
                <select className={inputCls} value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                  <option value="published">Published (Live)</option>
                  <option value="draft">Draft (Hidden)</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Product Image</label>
                <div className="mt-1 flex gap-2">
                  <input className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs" value={editing.coverImageUrl} onChange={(e) => setEditing({ ...editing, coverImageUrl: e.target.value })} />
                  <button type="button" onClick={() => setPickerOpen(true)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium"><ImageIcon className="h-3.5 w-3.5" /> Library</button>
                </div>
              </div>
              <div className="sm:col-span-2"><label className={labelCls}>Short Summary *</label><textarea rows={2} required className={inputCls} value={editing.shortDescription} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className={labelCls}>Full Description (Verified info only)</label><textarea rows={3} className={inputCls} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
              <div><label className={labelCls}>Composition (Approved)</label><input className={inputCls} value={editing.composition} onChange={(e) => setEditing({ ...editing, composition: e.target.value })} /></div>
              <div><label className={labelCls}>Dosage Form</label><input className={inputCls} value={editing.dosageForm} onChange={(e) => setEditing({ ...editing, dosageForm: e.target.value })} /></div>
              <div><label className={labelCls}>Strength</label><input className={inputCls} value={editing.strength} onChange={(e) => setEditing({ ...editing, strength: e.target.value })} /></div>
              <div><label className={labelCls}>Packaging Information</label><input className={inputCls} value={editing.packagingInfo} onChange={(e) => setEditing({ ...editing, packagingInfo: e.target.value })} /></div>
              <div><label className={labelCls}>Manufacturer</label><input className={inputCls} value={editing.manufacturer} onChange={(e) => setEditing({ ...editing, manufacturer: e.target.value })} /></div>
              <div><label className={labelCls}>Sourcing Information</label><input className={inputCls} value={editing.sourcingInfo} onChange={(e) => setEditing({ ...editing, sourcingInfo: e.target.value })} /></div>
              <div><label className={labelCls}>Regulatory / Registration Info</label><input className={inputCls} value={editing.regulatoryInfo} onChange={(e) => setEditing({ ...editing, regulatoryInfo: e.target.value })} /></div>
              <div><label className={labelCls}>Markets Served</label><input className={inputCls} value={editing.marketsServed} onChange={(e) => setEditing({ ...editing, marketsServed: e.target.value })} /></div>
              <div className="sm:col-span-2 flex items-center gap-2 pt-1">
                <input id="prod-feat" type="checkbox" checked={editing.isFeatured} onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })} />
                <label htmlFor="prod-feat" className="text-xs font-medium text-slate-700">Feature this product on the homepage</label>
              </div>
              <div><label className={labelCls}>SEO Title</label><input className={inputCls} value={editing.seoTitle} onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })} /></div>
              <div><label className={labelCls}>SEO Description</label><input className={inputCls} value={editing.seoDescription} onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })} /></div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700">Cancel</button>
              <button type="submit" className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white">Save Product</button>
            </div>
          </form>
        </div>
      )}

      <MediaPickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={(url) => editing && setEditing({ ...editing, coverImageUrl: url })} folder="products" />
    </div>
  );
}
