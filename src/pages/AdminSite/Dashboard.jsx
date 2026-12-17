import { useEffect, useState } from "react";
import { getCategories } from "../../api/CategoryApi";
import { getHouses } from "../../api/HouseApi";
import { getCurrentUser } from "../../api/UserApi";
import { apiRequest } from "../../api/Api";

const asList = (res) => {
  const d = res?.data ?? res;
  if (Array.isArray(d)) return d;
  if (Array.isArray(d?.data)) return d.data;
  if (Array.isArray(d?.items)) return d.items;
  if (Array.isArray(d?.users)) return d.users;
  if (Array.isArray(d?.houses)) return d.houses;
  if (Array.isArray(d?.posts)) return d.posts;
  return [];
};

const asTotal = (res, list) => {
  const d = res?.data ?? res;
  const n =
    d?.total ??
    d?.meta?.total ??
    d?.pagination?.total ??
    res?.meta?.total ??
    (Array.isArray(d) ? d.length : null);
  return typeof n === "number" ? n : list.length;
};

const monthKey = (dateStr) => {
  const d = dateStr ? new Date(dateStr) : null;
  if (!d || Number.isNaN(d.getTime())) return null;
  return d.getMonth();
};

const buildMonthlySeries = (items, dateField, valueKey) => {
  const counts = Array(12).fill(0);
  items.forEach((item) => {
    const idx = monthKey(item?.[dateField]);
    if (idx !== null) counts[idx] += 1;
  });
  return MONTHS.map((month, i) => ({ month, [valueKey]: counts[i] }));
};

const normalizeStatus = (s) => {
  const v = String(s || "").toLowerCase();
  if (v === "published" || v === "approved" || v === "active") return "Published";
  if (v === "pending") return "Pending";
  if (v === "rejected") return "Rejected";
  if (v === "rented") return "Rented";
  return s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : "Unknown";
};

const pickImage = (post) => {
  const img =
    post?.thumbnail ||
    post?.image ||
    post?.image_url ||
    post?.photo ||
    post?.house?.image ||
    post?.house?.thumbnail ||
    (Array.isArray(post?.images) && (post.images[0]?.url || post.images[0]?.image_url || post.images[0])) ||
    "";
  return typeof img === "string" && img ? img : "https://placehold.co/120x80?text=No+Image";
};

const mapPost = (post) => {
  const house = post?.house || {};
  const locationObj = post?.location || house?.location || null;
  const location =
    (typeof locationObj === "string" && locationObj) ||
    locationObj?.name ||
    locationObj?.city ||
    [locationObj?.district, locationObj?.province].filter(Boolean).join(", ") ||
    post?.location_name ||
    "-";
  return {
    id: post?.id ?? house?.id ?? "-",
    image: pickImage(post),
    title: post?.title || house?.title || house?.name || "Untitled",
    owner: post?.user?.name || post?.owner?.name || post?.owner_name || house?.owner?.name || "-",
    category: post?.category?.name || house?.category?.name || post?.category_name || "-",
    location,
    price: Number(post?.price ?? post?.rental_price ?? house?.price ?? 0),
    period: post?.rental_period || post?.period || house?.rental_period || "month",
    status: normalizeStatus(post?.status),
    created_at: post?.created_at,
  };
};
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Bell,
  ChevronDown,
  Clock,
  FileText,
  FolderOpen,
  Home,
  Menu,
  Search,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const EMPTY_DATA = {
  stats: {
    totalUsers: { value: 0, trend: 0, trendLabel: "vs last month" },
    totalHouses: { value: 0, trend: 0, trendLabel: "vs last month" },
    publishedPosts: { value: 0, trend: 0, trendLabel: "vs last month" },
    pendingPosts: { value: 0, trend: 0, trendLabel: "awaiting review" },
    totalCategories: { value: 0, trend: 0, trendLabel: "active categories" },
  },
  registrationSeries: MONTHS.map((month) => ({ month, users: 0 })),
  postsByMonth: MONTHS.map((month) => ({ month, posts: 0 })),
  statusBreakdown: [
    { name: "Published", value: 0, color: "#22C55E" },
    { name: "Pending", value: 0, color: "#F59E0B" },
    { name: "Rejected", value: 0, color: "#EF4444" },
  ],
  activities: [],
  recentPosts: [],
};

const VIEW_MODES = ["Live Data", "Loading", "Empty", "Error"];

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value ?? 0);
}

function formatPrice(value) {
  return `$${new Intl.NumberFormat("en-US").format(value ?? 0)}`;
}

function TrendBadge({ trend, label }) {
  const isUp = trend > 0;
  const isDown = trend < 0;
  const color = isUp ? "text-emerald-600" : isDown ? "text-red-500" : "text-slate-500";
  const Icon = isUp ? TrendingUp : isDown ? TrendingDown : Clock;
  const text = isUp ? `+${trend}%` : isDown ? `${trend}%` : "0%";

  return (
    <div className={`mt-3 flex items-center gap-1.5 text-xs font-medium ${color}`}>
      <Icon className="h-3.5 w-3.5" />
      <span>{text}</span>
      <span className="font-normal text-slate-400">{label}</span>
    </div>
  );
}

function StatCard({ label, value, trend, trendLabel, icon: Icon, iconBg, iconColor, loading }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500">{label}</p>
          {loading ? (
            <div className="mt-3 h-8 w-24 animate-pulse rounded-md bg-slate-100" />
          ) : (
            <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{formatNumber(value)}</p>
          )}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}>
          <Icon className={`h-5 w-5 ${iconColor}`} />
        </div>
      </div>
      {loading ? (
        <div className="mt-3 h-4 w-32 animate-pulse rounded bg-slate-100" />
      ) : (
        <TrendBadge trend={trend} label={trendLabel} />
      )}
    </div>
  );
}

function CardShell({ title, subtitle, right, children, className = "" }) {
  return (
    <div className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </div>
  );
}

function ChartEmpty({ message }) {
  return (
    <div className="flex h-[280px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
          <FolderOpen className="h-5 w-5 text-slate-400" />
        </div>
        <p className="text-sm font-medium text-slate-600">{message}</p>
        <p className="mt-1 text-xs text-slate-400">Data will appear here once available.</p>
      </div>
    </div>
  );
}

function ChartError({ message }) {
  return (
    <div className="flex h-[280px] items-center justify-center rounded-lg border border-dashed border-red-200 bg-red-50/40">
      <div className="text-center">
        <p className="text-sm font-medium text-red-600">{message}</p>
        <p className="mt-1 text-xs text-red-400">Please try refreshing the page.</p>
      </div>
    </div>
  );
}

function ChartSkeleton() {
  return <div className="h-[280px] animate-pulse rounded-lg bg-slate-100" />;
}

function StatusPill({ status }) {
  const styles = {
    Published: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    Pending: "bg-amber-50 text-amber-700 ring-amber-200",
    Rejected: "bg-red-50 text-red-700 ring-red-200",
  };
  const dot = {
    Published: "bg-emerald-500",
    Pending: "bg-amber-500",
    Rejected: "bg-red-500",
  };
  const style = styles[status] || "bg-slate-50 text-slate-600 ring-slate-200";
  const dotStyle = dot[status] || "bg-slate-400";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
      {status}
    </span>
  );
}

function StatusLegend({ data, total }) {
  return (
    <div className="space-y-4">
      {data.map((item) => {
        const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : "0.0";
        return (
          <div key={item.name} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-sm text-slate-600">{item.name}</span>
            </div>
            <div className="flex items-center gap-4 text-sm">
              <span className="w-12 text-right font-medium text-slate-900">{pct}%</span>
              <span className="w-10 text-right text-slate-500">{formatNumber(item.value)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
export default function Dashboard({
  stats: statsProp,
  registrationSeries: registrationProp,
  postsByMonth: postsByMonthProp,
  statusBreakdown: statusProp,
  activities: activitiesProp,
  recentPosts: recentPostsProp,
  currentUser: currentUserProp,
}) {
  const [viewMode, setViewMode] = useState("Live Data");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [fetched, setFetched] = useState({
    stats: EMPTY_DATA.stats,
    registrationSeries: EMPTY_DATA.registrationSeries,
    postsByMonth: EMPTY_DATA.postsByMonth,
    statusBreakdown: EMPTY_DATA.statusBreakdown,
    activities: EMPTY_DATA.activities,
    recentPosts: EMPTY_DATA.recentPosts,
    currentUser: null,
  });

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setFetchError("");
      try {
        const [usersRes, housesRes, adminHousesRes, categoriesRes, postsRes, adminPostsRes, pendingRes, publishedRes, rejectedRes, rentedRes, meRes] =
          await Promise.all([
            apiRequest("/admin/users").catch(() => null),
            getHouses().catch(() => null),
            apiRequest("/admin/houses").catch(() => null),
            getCategories().catch(() => null),
            apiRequest("/posts").catch(() => null),
            apiRequest("/admin/house-posts").catch(() => null),
            apiRequest("/admin/house-posts?status=pending").catch(() => null),
            apiRequest("/admin/house-posts?status=published").catch(() => null),
            apiRequest("/admin/house-posts?status=rejected").catch(() => null),
            apiRequest("/admin/house-posts?status=rented").catch(() => null),
            getCurrentUser().catch(() => null),
          ]);
        if (cancelled) return;

        const users = asList(usersRes);
        const houses = asList(housesRes);
        const adminHouses = asList(adminHousesRes);
        const categories = asList(categoriesRes);
        const publicPosts = asList(postsRes).map(mapPost);
        const adminPosts = asList(adminPostsRes).map(mapPost);
        const pending = asList(pendingRes).map(mapPost);
        const posts = adminPostsRes ? adminPosts : publicPosts;
        const housesList = adminHousesRes ? adminHouses : houses;

        const publishedCount = publishedRes ? asTotal(publishedRes, asList(publishedRes)) : posts.filter((p) => p.status === "Published").length;
        const pendingCount = pendingRes ? asTotal(pendingRes, pending) : posts.filter((p) => p.status === "Pending").length;
        const rejectedCount = rejectedRes ? asTotal(rejectedRes, asList(rejectedRes)) : posts.filter((p) => p.status === "Rejected").length;
        const rentedCount = rentedRes ? asTotal(rentedRes, asList(rentedRes)) : posts.filter((p) => p.status === "Rented").length;

        const recent = [...posts]
          .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
          .slice(0, 8);

        const mePayload = meRes?.data ?? meRes ?? null;
        const me = mePayload?.user ?? (mePayload?.role ? mePayload : null);

        setFetched({
          stats: {
            totalUsers: { value: asTotal(usersRes, users), trend: 0, trendLabel: "total registered" },
            totalHouses: { value: asTotal(adminHousesRes ?? housesRes, housesList), trend: 0, trendLabel: "total houses" },
            publishedPosts: { value: publishedCount, trend: 0, trendLabel: "published posts" },
            pendingPosts: { value: pendingCount, trend: 0, trendLabel: "awaiting review" },
            totalCategories: { value: asTotal(categoriesRes, categories), trend: 0, trendLabel: "active categories" },
          },
          registrationSeries: buildMonthlySeries(users, "created_at", "users"),
          postsByMonth: buildMonthlySeries(posts, "created_at", "posts"),
          statusBreakdown: [
            { name: "Published", value: publishedCount, color: "#22C55E" },
            { name: "Pending", value: pendingCount, color: "#F59E0B" },
            { name: "Rejected", value: rejectedCount, color: "#EF4444" },
            { name: "Rented", value: rentedCount, color: "#64748B" },
          ].filter((s) => s.value > 0 || ["Published", "Pending", "Rejected"].includes(s.name)),
          activities: recent.slice(0, 5).map((p, i) => ({
            id: p.id ?? i,
            actor: p.owner || "User",
            action: `submitted "${p.title}"`,
            meta: [p.category, p.location].filter((x) => x && x !== "-").join(" · ") || "House post",
            time: p.created_at ? new Date(p.created_at).toLocaleDateString() : "-",
            avatar: (p.owner || "U")
              .split(" ")
              .filter(Boolean)
              .slice(0, 2)
              .map((s) => s[0].toUpperCase())
              .join(""),
            color: ["bg-blue-100 text-blue-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-700", "bg-violet-100 text-violet-700", "bg-sky-100 text-sky-700"][i % 5],
          })),
          recentPosts: recent,
          currentUser: me,
        });
      } catch (err) {
        if (!cancelled) setFetchError(err?.message || "Failed to load dashboard data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const isLoading = viewMode === "Loading" || (viewMode === "Live Data" && loading);
  const isError = viewMode === "Error" || (viewMode === "Live Data" && !!fetchError && !loading);
  const isEmpty = viewMode === "Empty";

  const liveSource = {
    stats: statsProp ?? fetched.stats,
    registrationSeries: registrationProp ?? fetched.registrationSeries,
    postsByMonth: postsByMonthProp ?? fetched.postsByMonth,
    statusBreakdown: statusProp ?? fetched.statusBreakdown,
    activities: activitiesProp ?? fetched.activities,
    recentPosts: recentPostsProp ?? fetched.recentPosts,
  };
  const currentUser = currentUserProp ?? fetched.currentUser;

  const stats = isEmpty ? EMPTY_DATA.stats : liveSource.stats;
  const registrationSeries = isEmpty ? EMPTY_DATA.registrationSeries : liveSource.registrationSeries;
  const postsByMonth = isEmpty ? EMPTY_DATA.postsByMonth : liveSource.postsByMonth;
  const statusBreakdown = isEmpty ? EMPTY_DATA.statusBreakdown : liveSource.statusBreakdown;
  const activities = isEmpty ? EMPTY_DATA.activities : liveSource.activities;
  const recentPosts = isEmpty ? EMPTY_DATA.recentPosts : liveSource.recentPosts;

  const totalStatus = statusBreakdown.reduce((sum, item) => sum + (item.value || 0), 0);

  const hasRegistrationData = registrationSeries.some((d) => d.users > 0);
  const hasPostsData = postsByMonth.some((d) => d.posts > 0);
  const hasStatusData = totalStatus > 0;

  const q = search.trim().toLowerCase();
  const filteredPosts = q
    ? recentPosts.filter((p) =>
        [p.title, p.owner, p.category, p.location, p.status].some((v) =>
          String(v || "").toLowerCase().includes(q)
        )
      )
    : recentPosts;

  const statCards = [
    {
      key: "users",
      label: "Total Users",
      icon: Users,
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      ...stats.totalUsers,
    },
    {
      key: "houses",
      label: "Total Houses",
      icon: Home,
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      ...stats.totalHouses,
    },
    {
      key: "published",
      label: "Published Posts",
      icon: FileText,
      iconBg: "bg-violet-50",
      iconColor: "text-violet-600",
      ...stats.publishedPosts,
    },
    {
      key: "pending",
      label: "Pending Posts",
      icon: Clock,
      iconBg: "bg-amber-50",
      iconColor: "text-amber-600",
      ...stats.pendingPosts,
    },
    {
      key: "categories",
      label: "Total Categories",
      icon: FolderOpen,
      iconBg: "bg-rose-50",
      iconColor: "text-rose-600",
      ...stats.totalCategories,
    },
  ];

  const displayName = currentUser?.name || "Admin";
  const displayRole = currentUser?.role || "Administrator";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("") || "A";
  const notificationCount = isEmpty ? 0 : stats.pendingPosts?.value ?? 0;

  return (
    <div className="min-h-full bg-[#F8FAFC]">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-100 bg-white/95 px-6 backdrop-blur">
        <div className="flex items-center gap-3">
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-slate-900">Welcome back, {displayName}</p>
            <p className="text-xs text-slate-500">Here&apos;s what&apos;s happening with your properties today.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative hidden md:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search posts, owners..."
              className="h-9 w-64 rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <button
            type="button"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
            {notificationCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                {notificationCount > 99 ? "99+" : notificationCount}
              </span>
            )}
          </button>

          <div className="hidden h-8 w-px bg-slate-200 sm:block" />

          <button
            type="button"
            className="flex items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-slate-50"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-semibold text-white">
              {initials}
            </div>
            <div className="hidden text-left lg:block">
              <p className="text-sm font-medium leading-tight text-slate-900">{displayName}</p>
              <p className="text-xs capitalize text-slate-500">{displayRole}</p>
            </div>
            <ChevronDown className="hidden h-4 w-4 text-slate-400 lg:block" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-6 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Dashboard</h1>
            <p className="mt-1 text-sm text-slate-500">Overview of users, properties, and posting activity.</p>
          </div>
          <div className="inline-flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
            {VIEW_MODES.map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active ? "bg-blue-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>
        </div>

        {isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {fetchError || "Unable to load dashboard data. Check your connection and try again."}
          </div>
        )}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statCards.map((card) => (
            <StatCard
              key={card.key}
              label={card.label}
              value={card.value}
              trend={card.trend}
              trendLabel={card.trendLabel}
              icon={card.icon}
              iconBg={card.iconBg}
              iconColor={card.iconColor}
              loading={isLoading}
            />
          ))}
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <CardShell
            title="User Registration Statistics"
            subtitle="New user sign-ups over the last 12 months"
            right={
              !isLoading && !isError && hasRegistrationData ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  <TrendingUp className="h-3.5 w-3.5" />
                  +12.5%
                </span>
              ) : null
            }
          >
            {isLoading ? (
              <ChartSkeleton />
            ) : isError ? (
              <ChartError message="Could not load registration data." />
            ) : !hasRegistrationData ? (
              <ChartEmpty message="No registration data yet" />
            ) : (
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={registrationSeries} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="usersFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="4 4" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#64748B" }} allowDecimals={false} />
                    <Tooltip
                      cursor={{ stroke: "#CBD5E1", strokeDasharray: "4 4" }}
                      contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", boxShadow: "0 4px 12px rgba(15,23,42,0.06)" }}
                    />
                    <Area
                      type="monotone"
                      dataKey="users"
                      name="Users"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      fill="url(#usersFill)"
                      dot={false}
                      activeDot={{ r: 5, fill: "#2563EB", stroke: "#fff", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardShell>

          <CardShell
            title="House Posts by Month"
            subtitle="Posts created per month this year"
            right={
              !isLoading && !isError ? (
                <div className="text-right">
                  <p className="text-xs text-slate-500">Total posts</p>
                  <p className="text-lg font-semibold text-slate-900">
                    {formatNumber(postsByMonth.reduce((s, d) => s + (d.posts || 0), 0))}
                  </p>
                </div>
              ) : null
            }
          >
            {isLoading ? (
              <ChartSkeleton />
            ) : isError ? (
              <ChartError message="Could not load post statistics." />
            ) : !hasPostsData ? (
              <ChartEmpty message="No post data yet" />
            ) : (
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={postsByMonth} margin={{ top: 10, right: 10, left: -10, bottom: 0 }} barCategoryGap="18%">
                    <CartesianGrid strokeDasharray="4 4" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                    <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#64748B" }} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: "#F1F5F9" }}
                      contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0", boxShadow: "0 4px 12px rgba(15,23,42,0.06)" }}
                    />
                    <Bar dataKey="posts" name="Posts" radius={[6, 6, 0, 0]} maxBarSize={42}>
                      {postsByMonth.map((entry, index) => (
                        <Cell
                          key={entry.month}
                          fill={index === postsByMonth.length - 1 ? "#22C55E" : "#3B82F6"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardShell>
        </section>
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <CardShell title="House Posts by Status" subtitle="Current distribution of all house posts">
            {isLoading ? (
              <ChartSkeleton />
            ) : isError ? (
              <ChartError message="Could not load status breakdown." />
            ) : (
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                <div className="relative h-[240px] w-[240px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={hasStatusData ? statusBreakdown : [{ name: "No data", value: 1, color: "#E2E8F0" }]}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={72}
                        outerRadius={100}
                        paddingAngle={hasStatusData ? 3 : 0}
                        stroke="none"
                      >
                        {(hasStatusData ? statusBreakdown : [{ name: "No data", value: 1, color: "#E2E8F0" }]).map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      {hasStatusData && <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E2E8F0" }} />}
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-semibold text-slate-900">{formatNumber(totalStatus)}</span>
                    <span className="text-xs font-medium text-slate-500">Total posts</span>
                  </div>
                </div>
                <div className="w-full flex-1">
                  <StatusLegend data={statusBreakdown} total={totalStatus} />
                </div>
              </div>
            )}
          </CardShell>

          <CardShell
            title="Recent Activity"
            subtitle="Latest actions across the platform"
            right={
              <button type="button" className="text-sm font-medium text-blue-600 transition-colors hover:text-blue-700 hover:underline">
                View all
              </button>
            }
          >
            {isLoading ? (
              <div className="space-y-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-3/4 animate-pulse rounded bg-slate-100" />
                      <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed border-red-200 bg-red-50/40">
                <p className="text-sm font-medium text-red-600">Could not load recent activity.</p>
              </div>
            ) : activities.length === 0 ? (
              <div className="flex h-[240px] items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50/60">
                <div className="text-center">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                    <Clock className="h-5 w-5 text-slate-400" />
                  </div>
                  <p className="text-sm font-medium text-slate-600">No recent activity</p>
                  <p className="mt-1 text-xs text-slate-400">Actions from admins and users will show up here.</p>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {activities.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${item.color}`}>
                      {item.avatar}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-700">
                        <span className="font-medium text-slate-900">{item.actor}</span>{" "}
                        {item.action}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">{item.meta}</p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap text-xs text-slate-400">{item.time}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardShell>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Recent House Posts</h3>
              <p className="mt-1 text-sm text-slate-500">Latest property listings submitted to the platform.</p>
            </div>
            <button
              type="button"
              className="inline-flex items-center justify-center self-start rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-blue-700"
            >
              Manage All Posts &rarr;
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="h-12 w-16 animate-pulse rounded-lg bg-slate-100" />
                  <div className="h-4 flex-1 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
                  <div className="h-4 w-20 animate-pulse rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="flex items-center justify-center px-6 py-16">
              <div className="text-center">
                <p className="text-sm font-medium text-red-600">Failed to load recent posts.</p>
                <p className="mt-1 text-xs text-slate-500">Check the connection and refresh to try again.</p>
              </div>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="flex items-center justify-center px-6 py-16">
              <div className="text-center">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100">
                  <Home className="h-5 w-5 text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-700">
                  {recentPosts.length === 0 ? "No house posts yet" : "No posts match your search"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {recentPosts.length === 0
                    ? "New listings will appear here once owners submit them."
                    : "Try a different keyword or clear the search."}
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">House</th>
                    <th className="px-5 py-3">Owner</th>
                    <th className="px-5 py-3">Category</th>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3">Price</th>
                    <th className="px-5 py-3">Period</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPosts.map((post) => (
                    <tr key={post.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img
                            src={post.image}
                            alt={post.title}
                            className="h-12 w-16 rounded-lg border border-slate-200 object-cover bg-slate-100"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">{post.title}</p>
                            <p className="text-xs text-slate-400">ID #{post.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-700">{post.owner}</td>
                      <td className="px-5 py-3 text-slate-700">{post.category}</td>
                      <td className="px-5 py-3 text-slate-600">{post.location}</td>
                      <td className="px-5 py-3 font-medium text-slate-900">{formatPrice(post.price)}</td>
                      <td className="px-5 py-3 capitalize text-slate-600">{post.period}</td>
                      <td className="px-5 py-3">
                        <StatusPill status={post.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}