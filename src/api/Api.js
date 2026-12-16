const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const getToken = () => localStorage.getItem("token");

export const setToken = (token) => {
  if (token) localStorage.setItem("token", token);
  else localStorage.removeItem("token");
};

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    Accept: "application/json",
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  } catch {
    throw new Error("Cannot reach API. Check VITE_API_BASE_URL / backend server.");
  }

  const data = await res.json().catch(() => null);

  if (res.status === 401) {
    setToken(null);
  }

  if (!res.ok) {
    const message =
      data?.message ||
      (data?.errors && Object.values(data.errors).flat().join(" ")) ||
      `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  return data;
}

export { BASE_URL };
