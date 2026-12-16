import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { getCurrentUser, login } from "../api/UserApi";
import { getToken, setToken } from "../api/Api";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (getToken()) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await login({ email, password });
      const payload = res?.data ?? res ?? {};
      let user = payload?.user ?? (payload?.role ? payload : res?.user ?? null);

      if (!user?.role) {
        try {
          const me = await getCurrentUser();
          const mePayload = me?.data ?? me ?? {};
          user = mePayload?.user ?? (mePayload?.role ? mePayload : null);
        } catch {
          // ignore; handled below
        }
      }

      const role = String(user?.role ?? "").toLowerCase();
      if (role !== "admin") {
        setToken(null);
        setError(
          `Access denied. Admin account required (role: ${user?.role ?? "missing"}).`
        );
        return;
      }
      if (user?.status && String(user.status).toLowerCase() !== "active") {
        setToken(null);
        setError("Access denied. Admin account is not active.");
        return;
      }
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <h1 className="text-2xl font-semibold text-slate-800 mb-1">Admin Login</h1>
        <p className="text-sm text-slate-500 mb-6">Sign in to manage House4Rent.</p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="admin@example.com"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="Your password"
              autoComplete="current-password"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
