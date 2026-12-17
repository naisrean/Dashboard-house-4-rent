import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BadgeCheck,
  Ban,
  Bell,
  Calendar,
  ChevronDown,
  Hash,
  Home,
  Mail,
  MapPin,
  Menu,
  Pencil,
  Phone,
  Search,
  Shield,
  Trash2,
  X,
} from "lucide-react";
import { apiRequest } from "../../api/Api";
import { deleteUser, getCurrentUser, getUser, updateUser } from "../../api/UserApi";

const asList = (v) => (Array.isArray(v) ? v : Array.isArray(v?.data) ? v.data : []);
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
  String(name || "U").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "U";
const pickImage = (post) => {
  const img = post?.thumbnail || post?.image || post?.image_url || post?.house?.image ||
    (Array.isArray(post?.images) && (post.images[0]?.url || post.images[0]?.image_url || post.images[0]));
  return typeof img === "string" && img ? img : "https://placehold.co/160x120?text=No+Image";
};
const normalizePostStatus = (s) => {
  const v = String(s || "").toLowerCase();
  if (v === "published" || v === "approved") return "Published";
  if (v === "pending") return "Pending";
  if (v === "rejected") return "Rejected";
  if (v === "rented") return "Rented";
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "Unknown";
};
const mapPost = (p) => {
  const house = p?.house || {};
  const loc = p?.location || house?.location || {};
  const location = typeof loc === "string" ? loc : [loc.district, loc.province].filter(Boolean).join(", ") || "-";
  const dims = [house.length || p?.length, house.width || p?.width].filter((n) => n != null && n !== "").join("m x ");
  return {
    id: p?.id,
    title: p?.title || house?.title || house?.name || "Untitled",
    image: pickImage(p),
    status: normalizePostStatus(p?.status),
    type: p?.category?.name || house?.category?.name || "-",
    location,
    dimensions: dims ? `${dims}m` : "-",
    price: Number(p?.price ?? p?.rental_price ?? house?.price ?? 0),
    period: p?.rental_period || p?.period || "month",
  };
};
const mapUser = (u) => ({
  id: u?.id,
  name: u?.name || "Unnamed",
  email: u?.email || "-",
  phone: u?.phone || "",
  role: normalizeRole(u?.role),
  status: normalizeStatus(u?.status),
  createdAt: u?.created_at,
  avatar: u?.profile_image_url || u?.avatar || "",
  location: u?.location || u?.address || [u?.district, u?.province].filter(Boolean).join(", ") || "-",
  verified: !!(u?.email_verified_at || u?.verified),
});

function StatusBadge({ status }) {
  const s = normalizeStatus(status);
  const tone = s === "Active" ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : s === "Blocked" ? "bg-red-50 text-red-700 ring-red-200" : "bg-slate-100 text-slate-600 ring-slate-200";
  const dot = s === "Active" ? "bg-emerald-500" : s === "Blocked" ? "bg-red-500" : "bg-slate-400";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${tone}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {s}
    </span>
  );
}

function PostStatusBadge({ status }) {
  const map = {
    Published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    Pending: "bg-amber-50 text-amber-700 ring-amber-200",
    Rejected: "bg-red-50 text-red-700 ring-red-200",
    Rented: "bg-slate-100 text-slate-700 ring-slate-200",
  };
  const dot = { Published: "bg-emerald-500", Pending: "bg-amber-500", Rejected: "bg-red-500", Rented: "bg-slate-500" };
  const s = normalizePostStatus(status);
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${map[s] || "bg-slate-100 text-slate-600 ring-slate-200"}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot[s] || "bg-slate-400"}`} />
      {s}
    </span>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 py-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500">
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
        <p className="mt-0.5 break-words text-sm text-slate-800">{value || "-"}</p>
      </div>
    </div>
  );
}

function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export default function ProfileUser() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [saves, setSaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState("houses");

  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "user", status: "active", password: "", password_confirmation: "" });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [res, meRes] = await Promise.all([getUser(id), getCurrentUser().catch(() => null)]);
        if (cancelled) return;
        const payload = res?.data ?? res ?? {};
        const u = payload?.user ?? (payload?.id ? payload : null);
        setUser(u ? mapUser(u) : null);
        setPosts(asList(payload?.house_posts ?? payload?.posts ?? u?.house_posts ?? u?.posts).map(mapPost));
        setSaves(asList(payload?.saved_posts ?? payload?.saves ?? payload?.favorites ?? u?.saved_posts ?? u?.saves).map((s) => mapPost(s?.house_post ?? s?.post ?? s)));
        const mePayload = meRes?.data ?? meRes ?? null;
        setMe(mePayload?.user ?? (mePayload?.role ? mePayload : null));
      } catch (e) {
        if (!cancelled) setError(e?.message || "Failed to load user profile.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [id]);

  const isSelf = me?.id && user?.id && me.id === user.id;
  const displayName = me?.name || "Admin";
  const displayRole = me?.role || "Administrator";

  const counts = useMemo(() => ({
    houses: posts.length,
    posts: posts.length,
    favorites: saves.length,
  }), [posts, saves]);

  const openEdit = () => {
    if (!user) return;
    setForm({
      name: user.name || "",
      email: user.email === "-" ? "" : user.email,
      phone: user.phone || "",
      role: user.role.toLowerCase(),
      status: user.status.toLowerCase(),
      password: "",
      password_confirmation: "",
    });
    setFormErrors({});
    setEditOpen(true);
  };

  const onFormChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setFormErrors((p) => ({ ...p, [name]: "", form: "" }));
  };

  const submitEdit = async (e) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setFormErrors({});
    try {
      const payload = { name: form.name.trim(), email: form.email.trim(), phone: form.phone.trim() || null, role: form.role, status: form.status };
      if (form.password) { payload.password = form.password; payload.password_confirmation = form.password_confirmation; }
      const res = await updateUser(user.id, payload);
      const updated = res?.data?.user ?? res?.user ?? res?.data ?? {};
      setUser((p) => ({ ...p, ...mapUser({ ...p, ...updated, name: updated.name ?? payload.name, email: updated.email ?? payload.email, phone: updated.phone ?? payload.phone ?? "", role: updated.role ?? payload.role, status: updated.status ?? payload.status }) }));
      setNotice("Profile updated successfully.");
      setEditOpen(false);
    } catch (err) {
      const apiErrors = err?.data?.errors || err?.data?.data || {};
      const mapped = {};
      Object.keys(apiErrors).forEach((k) => { const v = apiErrors[k]; mapped[k] = Array.isArray(v) ? v[0] : String(v); });
      setFormErrors(Object.keys(mapped).length ? mapped : { form: err?.message || "Failed to update user." });
    } finally {
      setSaving(false);
    }
  };

  const toggleBlock = async () => {
    if (!user) return;
    const next = user.status === "Blocked" ? "active" : "blocked";
    if (!window.confirm(`${next === "blocked" ? "Block" : "Unblock"} "${user.name}"?`)) return;
    try {
      await updateUser(user.id, { status: next });
      setUser((p) => ({ ...p, status: normalizeStatus(next) }));
      setNotice(`User ${next === "blocked" ? "blocked" : "unblocked"}.`);
    } catch (e) {
      setNotice(e?.message || "Failed to update status.");
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    if (!window.confirm(`Delete "${user.name}"? This cannot be undone.`)) return;
    try {
      await deleteUser(user.id);
      navigate("/user", { replace: true });
    } catch (e) {
      setNotice(e?.message || "Failed to delete user.");
    }
  };

  const handlePostAction = async (post, action) => {
    try {
      await apiRequest(`/admin/house-posts/${post.id}/${action}`, { method: "POST" });
      const next = action === "publish" ? "Published" : "Rejected";
      setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, status: next } : p)));
      setNotice(`Post "${post.title}" ${action === "publish" ? "approved" : "rejected"}.`);
    } catch (e) {
      setNotice(e?.message || `Failed to ${action} post.`);
    }
  };

  const inputCls = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-400";
  const tabBtn = (key, label, count) => {
    const active = tab === key;
    return (
      <button type="button" onClick={() => setTab(key)} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors ${active ? "bg-blue-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
        {label}
        <span className={`inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"}`}>{count}</span>
      </button>
    );
  };

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-100 bg-white/95 px-6 backdrop-blur">
        <div className="flex items-center gap-3">
          <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-700" aria-label="Toggle sidebar">
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-slate-900">Welcome back, {displayName}</p>
            <p className="text-xs text-slate-500">User profile and activity overview.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input placeholder="Search..." className="h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100" />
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
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <button type="button" onClick={() => navigate("/user")} className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-blue-600">
              <ArrowLeft className="h-4 w-4" />
              Back to User Management
            </button>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">User Profile</h1>
            <p className="mt-1 text-sm text-slate-500">Review account details, listings, and moderation actions.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={openEdit} disabled={!user || loading} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60">
              <Pencil className="h-4 w-4" />
              Edit Profile
            </button>
            <button type="button" onClick={toggleBlock} disabled={!user || loading || isSelf} className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-700 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60" title={isSelf ? "You cannot block your own account" : undefined}>
              <Ban className="h-4 w-4" />
              {user?.status === "Blocked" ? "Unblock User" : "Block User"}
            </button>
            <button type="button" onClick={handleDelete} disabled={!user || loading || isSelf} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60" title={isSelf ? "You cannot delete your own account" : undefined}>
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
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

        {loading ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mx-auto h-24 w-24 animate-pulse rounded-full bg-slate-100" />
              <div className="mx-auto mt-4 h-5 w-40 animate-pulse rounded bg-slate-100" />
              <div className="mx-auto mt-2 h-4 w-24 animate-pulse rounded bg-slate-100" />
              <div className="mt-6 space-y-4">
                {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-10 animate-pulse rounded bg-slate-100" />)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
              <div className="h-11 w-80 animate-pulse rounded-lg bg-slate-100" />
              <div className="mt-6 space-y-4">
                {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-100" />)}
              </div>
            </div>
          </div>
        ) : !user ? (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100">
              <Shield className="h-6 w-6 text-slate-400" />
            </div>
            <p className="text-sm font-medium text-slate-800">User not found</p>
            <p className="mt-1 text-sm text-slate-500">This user may have been deleted or the link is invalid.</p>
            <button type="button" onClick={() => navigate("/user")} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              <ArrowLeft className="h-4 w-4" /> Back to Users
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <aside className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="text-center">
                <div className="relative mx-auto h-24 w-24">
                  {user.avatar ? (
                    <img src={user.avatar} alt={user.name} className="h-24 w-24 rounded-full border-4 border-white object-cover shadow-sm ring-1 ring-slate-200" />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-full bg-blue-100 text-2xl font-semibold text-blue-700 ring-1 ring-blue-200">
                      {initials(user.name)}
                    </div>
                  )}
                  <span className={`absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-white ${user.status === "Active" ? "bg-emerald-500" : user.status === "Blocked" ? "bg-red-500" : "bg-slate-400"}`} />
                </div>

                <div className="mt-4 flex items-center justify-center gap-2">
                  <h2 className="text-xl font-semibold text-slate-900">{user.name}</h2>
                  {user.verified && <BadgeCheck className="h-5 w-5 text-blue-600" />}
                </div>
                <p className="mt-1 text-sm capitalize text-slate-500">{user.role}</p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-200">
                    {user.role === "Admin" ? "Administrator" : "User / Landlord"}
                  </span>
                  <StatusBadge status={user.status} />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 divide-x divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/70">
                <div className="px-2 py-4 text-center">
                  <p className="text-lg font-semibold text-slate-900">{counts.houses}</p>
                  <p className="mt-1 text-xs font-medium text-slate-500">Houses</p>
                </div>
                <div className="px-2 py-4 text-center">
                  <p className="text-lg font-semibold text-slate-900">{counts.posts}</p>
                  <p className="mt-1 text-xs font-medium text-slate-500">Posts</p>
                </div>
                <div className="px-2 py-4 text-center">
                  <p className="text-lg font-semibold text-slate-900">{counts.favorites}</p>
                  <p className="mt-1 text-xs font-medium text-slate-500">Favorites</p>
                </div>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-2">
                <InfoRow icon={Mail} label="Email Address" value={user.email} />
                <InfoRow icon={Phone} label="Phone Number" value={user.phone || "-"} />
                <InfoRow icon={MapPin} label="Primary Location" value={user.location || "-"} />
                <InfoRow icon={Calendar} label="Member Since" value={fmtDate(user.createdAt)} />
                <InfoRow icon={Hash} label="User ID" value={user.id ? `#${user.id}` : "-"} />
              </div>
            </aside>

            <section className="rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
              <div className="border-b border-slate-100 p-4 sm:p-5">
                <div className="inline-flex flex-wrap gap-2 rounded-xl bg-slate-50 p-1.5 ring-1 ring-slate-100">
                  {tabBtn("houses", "Houses & Posts", counts.posts)}
                  {tabBtn("favorites", "Saved Favorites", counts.favorites)}
                  {tabBtn("activity", "Activity & Security", 0)}
                </div>
              </div>

              <div className="p-4 sm:p-5">
                {tab === "houses" && (
                  <div className="space-y-4">
                    {posts.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
                        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200">
                          <Home className="h-5 w-5" />
                        </div>
                        <p className="text-sm font-medium text-slate-800">No houses or posts yet</p>
                        <p className="mt-1 text-sm text-slate-500">Listings submitted by this user will appear here.</p>
                      </div>
                    ) : (
                      posts.map((post) => (
                        <article key={post.id} className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 transition-shadow hover:shadow-sm sm:flex-row sm:items-center">
                          <img src={post.image} alt={post.title} className="h-28 w-full rounded-lg border border-slate-200 bg-slate-100 object-cover sm:h-24 sm:w-36 sm:shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-start gap-2">
                              <h3 className="text-base font-semibold text-slate-900">{post.title}</h3>
                              <PostStatusBadge status={post.status} />
                            </div>
                            <p className="mt-1 text-sm text-slate-500">{post.type} <span className="text-slate-300">•</span> {post.location}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                              <span>Size: <span className="font-medium text-slate-700">{post.dimensions}</span></span>
                              <span>Price: <span className="font-semibold text-slate-900">${post.price.toLocaleString()}</span><span className="text-slate-400">/{post.period}</span></span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                            <button type="button" onClick={() => handlePostAction(post, "publish")} disabled={post.status === "Published"} className="inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50">
                              Approve
                            </button>
                            <button type="button" onClick={() => handlePostAction(post, "reject")} disabled={post.status === "Rejected"} className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50">
                              Reject
                            </button>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                )}

                {tab === "favorites" && (
                  <div className="space-y-4">
                    {saves.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
                        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200">
                          <Home className="h-5 w-5" />
                        </div>
                        <p className="text-sm font-medium text-slate-800">No saved favorites</p>
                        <p className="mt-1 text-sm text-slate-500">Posts saved by this user will appear here.</p>
                      </div>
                    ) : (
                      saves.map((post) => (
                        <article key={`fav-${post.id}`} className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center">
                          <img src={post.image} alt={post.title} className="h-28 w-full rounded-lg border border-slate-200 bg-slate-100 object-cover sm:h-24 sm:w-36 sm:shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-start gap-2">
                              <h3 className="text-base font-semibold text-slate-900">{post.title}</h3>
                              <PostStatusBadge status={post.status} />
                            </div>
                            <p className="mt-1 text-sm text-slate-500">{post.type} <span className="text-slate-300">•</span> {post.location}</p>
                            <p className="mt-2 text-sm text-slate-500">Price: <span className="font-semibold text-slate-900">${post.price.toLocaleString()}</span><span className="text-slate-400">/{post.period}</span></p>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                )}

                {tab === "activity" && (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
                    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 ring-1 ring-slate-200">
                      <Shield className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-slate-800">No activity logs available</p>
                    <p className="mt-1 text-sm text-slate-500">Security and activity events for this account will appear here when available.</p>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {editOpen && user && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Edit Profile</h2>
                <p className="mt-1 text-sm text-slate-500">Update user details, role, status, or reset password.</p>
              </div>
              <button type="button" onClick={() => !saving && setEditOpen(false)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={submitEdit} className="space-y-4 px-6 py-5">
              {formErrors.form && <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formErrors.form}</div>}
              <Field label="Full name" error={formErrors.name}>
                <input name="name" value={form.name} onChange={onFormChange} required className={inputCls} />
              </Field>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Email" error={formErrors.email}>
                  <input name="email" type="email" value={form.email} onChange={onFormChange} required className={inputCls} />
                </Field>
                <Field label="Phone" error={formErrors.phone}>
                  <input name="phone" value={form.phone} onChange={onFormChange} className={inputCls} />
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Role" error={formErrors.role} hint={isSelf ? "You cannot change your own role." : undefined}>
                  <select name="role" value={form.role} onChange={onFormChange} disabled={isSelf} className={inputCls}>
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </Field>
                <Field label="Status" error={formErrors.status} hint={isSelf ? "You cannot deactivate your own account." : undefined}>
                  <select name="status" value={form.status} onChange={onFormChange} disabled={isSelf} className={inputCls}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="blocked">Blocked</option>
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="New password (optional)" error={formErrors.password} hint="Leave blank to keep current password.">
                  <input name="password" type="password" value={form.password} onChange={onFormChange} minLength={8} placeholder="Leave blank to keep" className={inputCls} />
                </Field>
                <Field label="Confirm new password" error={formErrors.password_confirmation}>
                  <input name="password_confirmation" type="password" value={form.password_confirmation} onChange={onFormChange} minLength={form.password ? 8 : undefined} placeholder="Re-enter password" className={inputCls} />
                </Field>
              </div>
              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => !saving && setEditOpen(false)} className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={saving} className="inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">{saving ? "Saving..." : "Save Changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
