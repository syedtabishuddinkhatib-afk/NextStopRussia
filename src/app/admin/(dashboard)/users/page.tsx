"use client";

import { useEffect, useState } from "react";
import { Plus, Shield, CheckCircle2 } from "lucide-react";
import { ALL_PERMISSIONS, PERMISSION_LABELS } from "@/lib/permissions";

interface Role {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  permissionsJson: string;
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  roleId: string;
  role: { id: string; name: string; slug: string };
}

export default function UsersRolesAdminPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", roleId: "" });
  const [notice, setNotice] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const res = await fetch("/api/admin/users");
    const data = await res.json();
    setUsers(data.users ?? []);
    setRoles(data.roles ?? []);
    if (!form.roleId && data.roles?.[0]) {
      setForm((f) => ({ ...f, roleId: data.roles[0].id }));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || "Could not create user.");
      return;
    }
    setShowAdd(false);
    setForm({ name: "", email: "", password: "", roleId: roles[0]?.id || "" });
    setNotice("User created. They will be forced to change their password on first login.");
    load();
  }

  async function togglePermission(role: Role, perm: string) {
    const current = JSON.parse(role.permissionsJson) as string[];
    const next = current.includes(perm) ? current.filter((p) => p !== perm) : [...current, perm];
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "role_permissions", id: role.id, roleId: role.id, permissions: next }),
    });
    setNotice(`Updated permissions for ${role.name}.`);
    load();
  }

  async function toggleActive(u: AdminUser) {
    await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, isActive: !u.isActive }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Users &amp; Roles</h1>
          <p className="text-sm text-slate-500">Manage administrator accounts and granular role permissions (RBAC).</p>
        </div>
        <button onClick={() => setShowAdd((v) => !v)} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
          <Plus className="h-4 w-4" /> Add Staff User
        </button>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      {showAdd && (
        <form onSubmit={createUser} className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Create Administrator Account</h2>
          {err && <p className="text-xs text-red-600">{err}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <input required type="password" minLength={10} placeholder="Temporary Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs" />
            <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-xs">
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white">Create Account</button>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase">
            <tr>
              <th className="px-5 py-3">Name</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Last Login</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-5 py-3 font-semibold text-slate-900">{u.name}</td>
                <td className="px-4 py-3 text-slate-600">{u.email}</td>
                <td className="px-4 py-3">{u.role.name}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${u.isActive ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                    {u.isActive ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-500">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString("en-GB") : "Never"}</td>
                <td className="px-5 py-3 text-right">
                  <button onClick={() => toggleActive(u)} className="rounded-md border border-slate-300 px-2.5 py-1 text-[11px] font-medium hover:bg-slate-50">
                    {u.isActive ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Role Permissions Matrix */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Shield className="h-5 w-5" /> Role Permission Matrix</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {roles.map((r) => {
            const perms = JSON.parse(r.permissionsJson) as string[];
            return (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="text-sm font-bold text-slate-900">{r.name}</h3>
                <p className="text-[11px] text-slate-500 mt-0.5 mb-4">{r.description}</p>
                <div className="space-y-2">
                  {ALL_PERMISSIONS.map((p) => (
                    <label key={p} className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={r.slug === "super_admin"}
                        checked={perms.includes(p)}
                        onChange={() => togglePermission(r, p)}
                        className="mt-0.5"
                      />
                      <span>{PERMISSION_LABELS[p]}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
