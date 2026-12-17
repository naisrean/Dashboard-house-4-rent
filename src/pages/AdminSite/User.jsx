import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, ChevronDown, Eye, Menu, Pencil, Search, UserPlus, Users, X } from "lucide-react";
import { createUser, deleteUser, getCurrentUser, getUsers, updateUser } from "../../api/UserApi";

const asList = (res) => {
  const d = res?.data ?? res;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.users)) return d.users;
  return [];
};

const normalizeRole = (r) => (String(r || "user").toLowerCase() === "admin" ? "Admin" : "User");
const normalizeStatus = (s) => {
  const v = String(s || "active").toLowerCase();
  if (v === "active") return "Active";
  if (v === "blocked") return "Blocked";
  if (v === "inactive" || v === "disabled") return "Inactive";
  return v.charAt(0).toUpperCase() + v.slice(1);
};

const fmtDate = (v) => {
  if (!v) return "-";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "-" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};

const initials = (name) =>
  String(name || "U")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "U";

const emptyForm = { name: "", email: "", phone: "", password: "", password_confirmation: "", role: "user", status: "active" };

function Pill({ children, tone = "slate" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    blue: "bg-blue-50 text-blue-700 ring-blue-200",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    red: "bg-red-50 text-red-700 ring-red-200",
    amber: "bg-amber-50 text-amber-700 ring-amber-200",
  };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${tones[tone] || tones.slate}`}>{children}</span>;
}

function StatusPill({ status }) {
  const s = normalizeStatus(status);
  const tone = s === "Active"
    ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
    : s === "Blocked"
      ? "bg-red-50 text-red-700 ring-red-200"
      : "bg-slate-100 text-slate-600 ring-slate-200";
  const dot = s === "Active" ? "bg-emerald-500" : s === "Blocked" ? "bg-red-500" : "bg-slate-400";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${tone}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {s}
    </span>
  );
}

function Field({ label, error, children, hint }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

const mapUser = (u) => ({
  id: u.id,
  name: u.name || "Unnamed",
  email: u.email || "-",
  phone: u.phone || "",
  role: normalizeRole(u.role),
  status: normalizeStatus(u.status),
  createdAt: u.created_at,
  avatar: u.profile_image_url || u.avatar || "",
});

export default function User() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [statusFilter, setStatusFilter] = useState("All Statuses");
  const [notice, setNotice] = useState("");

  const [modal, setModal] = useState({ open: false, mode: "add", user: null });
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [res, meRes] = await Promise.all([getUsers(1), getCurrentUser().catch(() => null)]);
        if (cancelled) return;
        setUsers(asList(res).map(mapUser));
        const mePayload = meRes?.data ?? meRes ?? null;
        setMe(mePayload?.user ?? (mePayload?.role ? mePayload : null));
      } catch (e) {
        if (!cancelled) setError(e?.message || "Failed to load users.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      const matchQ = !q || [u.name, u.email, u.phone].some((v) => String(v).toLowerCase().includes(q));
      const matchRole = roleFilter === "All Roles" || u.role === roleFilter;
      const matchStatus = statusFilter === "All Statuses" || u.status === statusFilter;
      return matchQ && matchRole && matchStatus;
    });
  }, [users, query, roleFilter, statusFilter]);

  const openAdd = () => {
    setForm(emptyForm);
    setFormErrors({});
    setModal({ open: true, mode: "add", user: null });
  };

  const openEdit = (u) => {
    setForm({
      name: u.name || "",
      email: u.email === "-" ? "" : u.email,
      phone: u.phone || "",
      password: "",
      password_confirmation: "",
      role: (u.role || "User").toLowerCase(),
      status: (u.status || "Active").toLowerCase(),
    });
    setFormErrors({});
    setModal({ open: true, mode: "edit", user: u });
  };

  const closeModal = () => {
    if (saving) return;
    setModal({ open: false, mode: "add", user: null });
    setFormErrors({});
  };

  const onFormChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setFormErrors((p) => ({ ...p, [name]: "", form: "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormErrors({});
    const isEdit = modal.mode === "edit";
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        role: form.role,
        status: form.status,
      };
      if (form.password) {
        payload.password = form.password;
        payload.password_confirmation = form.password_confirmation;
      }

      if (isEdit) {
        const res = await updateUser(modal.user.id, payload);
        const updated = res?.data?.user ?? res?.user ?? res?.data ?? null;
        const merged = mapUser({
          ...modal.user,
          ...updated,
          name: updated?.name ?? payload.name,
          email: updated?.email ?? payload.email,
          phone: updated?.phone ?? payload.phone ?? "",
          role: updated?.role ?? payload.role,
          status: updated?.status ?? payload.status,
          created_at: updated?.created_at ?? modal.user.createdAt,
          profile_image_url: updated?.profile_image_url ?? modal.user.avatar,
        });
        setUsers((prev) => prev.map((x) => (x.id === modal.user.id ? { ...x, ...merged } : x)));
        setNotice("User " + merged.name + " updated successfully.");
      } else {
        const res = await createUser({ ...payload, password: form.password, password_confirmation: form.password_confirmation });
        const created = res?.data?.user ?? res?.user ?? res?.data ?? null;
        const newUser = mapUser({
          ...created,
          name: created?.name ?? payload.name,
          email: created?.email ?? payload.email,
          phone: created?.phone ?? payload.phone ?? "",
          role: created?.role ?? payload.role,
          status: created?.status ?? payload.status,
          created_at: created?.created_at || new Date().toISOString(),
          profile_image_url: created?.profile_image_url || "",
          id: created?.id ?? Date.now(),
        });
        setUsers((prev) => [newUser, ...prev]);
        setNotice("User " + newUser.name + " created successfully.");
      }

      setModal({ open: false, mode: "add", user: null });
      setForm(emptyForm);
    } catch (err) {
      const apiErrors = err?.data?.errors || err?.data?.data || {};
      const mapped = {};
      Object.keys(apiErrors).forEach((k) => {
        const v = apiErrors[k];
        mapped[k] = Array.isArray(v) ? v[0] : String(v);
      });
      setFormErrors(mapped);
      if (Object.keys(mapped).length === 0) setFormErrors({ form: err?.message || ("Failed to " + (isEdit ? "update" : "create") + " user.") });
    } finally {
      setSaving(false);
    }
  };

  const handleView = (u) => {
    navigate("/user/" + u.id);
  };

  const handleDelete = async (u) => {
    if (!window.confirm("Delete user \"" + u.name + "\"? This cannot be undone.")) return;
    try {
      await deleteUser(u.id);
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      setNotice("User \"" + u.name + "\" deleted.");
    } catch (e) {
      setNotice(e?.message || "Failed to delete user.");
    }
  };

  const displayName = me?.name || "Admin";
  const displayRole = me?.role || "Administrator";
  const inputCls = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400";
  const isEdit = modal.mode === "edit";
  const isSelfEdit = isEdit && me?.id && modal.user?.id === me.id;

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-100 bg-white/95 px-6 backdrop-blur">
        <div className="flex items-center gap-3">
          <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700" aria-label="Toggle sidebar">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-slate-900">Welcome back, {displayName}</p>
            <p className="text-xs text-slate-500">Manage users, roles, and account access.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Quick search..." className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100" />
          </div>
          <button type="button" className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700" aria-label="Notifications">
            <Bell className="h-5 w-5" />
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
          </button>
          <div className="hidden h-8 w-px bg-slate-200 sm:block" />
          <div className="flex items-center gap-2 rounded-lg px-1.5 py-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">{initials(displayName)}</div>
            <div className="hidden text-left lg:block">
              <p className="text-sm font-medium leading-tight text-slate-900">{displayName}</p>
              <p className="text-xs capitalize text-slate-500">{displayRole}</p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 lg:block" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-6 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">User Management</h1>
            <p className="mt-1 text-sm text-slate-500">View and manage registered users, roles, and account status.</p>
          </div>
          <button type="button" onClick={openAdd} className="inline-flex items-center gap-2 self-start rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700">
            <UserPlus className="h-4 w-4" />
            Add User
          </button>
        </div>

        {notice && (
          <div className="flex items-start justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")} className="shrink-0 font-medium text-blue-700 hover:underline">Dismiss</button>
          </div>
        )}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, email, or phone..."
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option>All Roles</option>
                <option>Admin</option>
                <option>User</option>
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option>All Statuses</option>
                <option>Active</option>
                <option>Inactive</option>
                <option>Blocked</option>
              </select>
              <div className="text-sm text-slate-500 sm:ml-2">
                Showing <span className="font-semibold text-slate-900">{filtered.length}</span> of <span className="font-semibold text-slate-900">{users.length}</span> users
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Account Status</th>
                  <th className="px-5 py-3">Created Date</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-5 py-4" colSpan={7}>
                        <div className="flex items-center gap-4">
                          <div className="h-9 w-9 animate-pulse rounded-full bg-slate-100" />
                          <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
                          <div className="h-4 w-48 animate-pulse rounded bg-slate-100" />
                          <div className="ml-auto h-4 w-20 animate-pulse rounded bg-slate-100" />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-16">
                      <div className="mx-auto max-w-sm text-center">
                        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
                          <Users className="h-6 w-6 text-slate-400" />
                        </div>
                        <p className="text-sm font-medium text-slate-800">No users found</p>
                        <p className="mt-1 text-sm text-slate-500">
                          {users.length === 0 ? "No users have been registered yet." : "Try adjusting your search or filters."}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((u) => {
                    const isSelf = me?.id && u.id === me.id;
                    return (
                      <tr key={u.id} className="transition-colors hover:bg-slate-50/70">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {u.avatar ? (
                              <img src={u.avatar} alt={u.name} className="h-9 w-9 rounded-full border border-slate-200 object-cover" />
                            ) : (
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-xs font-semibold text-blue-700">
                                {initials(u.name)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-900">{u.name}</p>
                              <p className="text-xs text-slate-400">ID #{u.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-700">{u.email}</td>
                        <td className="px-5 py-4 text-slate-600">{u.phone || "-"}</td>
                        <td className="px-5 py-4">
                          <Pill tone={u.role === "Admin" ? "blue" : "slate"}>{u.role}</Pill>
                        </td>
                        <td className="px-5 py-4"><StatusPill status={u.status} /></td>
                        <td className="px-5 py-4 text-slate-600">{fmtDate(u.createdAt)}</td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-1">
                            <button type="button" onClick={() => handleView(u)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800" aria-label={"View " + u.name} title="View">
                              <Eye className="h-4 w-4" />
                            </button>
                            <button type="button" onClick={() => openEdit(u)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-blue-50 hover:text-blue-700" aria-label={"Edit " + u.name} title="Edit">
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(u)}
                              disabled={isSelf}
                              className="inline-flex h-8 items-center justify-center rounded-lg px-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                              title={isSelf ? "You cannot delete your own account" : "Delete user"}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{isEdit ? "Edit User" : "Add New User"}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {isEdit ? "Update user details, role, status, or reset their password." : "Create a new account. The user will be able to log in with these credentials."}
                </p>
              </div>
              <button type="button" onClick={closeModal} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
              {formErrors.form && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formErrors.form}</div>}

              <Field label="Full name" error={formErrors.name}>
                <input name="name" value={form.name} onChange={onFormChange} required maxLength={150} placeholder="e.g. John Doe" className={inputCls} />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Email address" error={formErrors.email}>
                  <input name="email" type="email" value={form.email} onChange={onFormChange} required placeholder="john@example.com" className={inputCls} />
                </Field>
                <Field label="Phone number (optional)" error={formErrors.phone}>
                  <input name="phone" value={form.phone} onChange={onFormChange} placeholder="012345678" className={inputCls} />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Role" error={formErrors.role} hint={isSelfEdit ? "You cannot change your own role." : undefined}>
                  <select name="role" value={form.role} onChange={onFormChange} disabled={isSelfEdit} className={inputCls}>
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </Field>
                <Field label="Status" error={formErrors.status} hint={isSelfEdit ? "You cannot deactivate your own account." : undefined}>
                  <select name="status" value={form.status} onChange={onFormChange} disabled={isSelfEdit} className={inputCls}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label={isEdit ? "New password (optional)" : "Password"} error={formErrors.password} hint={isEdit ? "Leave blank to keep current password." : undefined}>
                  <input name="password" type="password" value={form.password} onChange={onFormChange} required={!isEdit} minLength={8} placeholder={isEdit ? "Leave blank to keep" : "Min. 8 characters"} className={inputCls} />
                </Field>
                <Field label={isEdit ? "Confirm new password" : "Confirm password"} error={formErrors.password_confirmation}>
                  <input name="password_confirmation" type="password" value={form.password_confirmation} onChange={onFormChange} required={!isEdit || !!form.password} minLength={form.password ? 8 : undefined} placeholder="Re-enter password" className={inputCls} />
                </Field>
              </div>

              <p className="text-xs text-slate-500">{isEdit ? "Changes are saved via PUT /admin/users/{id}." : "Creates the account via POST /admin/users."}</p>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button type="button" onClick={closeModal} disabled={saving} className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
                  {saving ? (isEdit ? "Saving..." : "Creating...") : (isEdit ? "Save Changes" : "Create User")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

