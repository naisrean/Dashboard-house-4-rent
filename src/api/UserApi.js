import { apiRequest, setToken } from "./Api";

export const register = async (payload) => {
  const data = await apiRequest("/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data?.data?.token) setToken(data.data.token);
  return data;
};

export const login = async (payload) => {
  const data = await apiRequest("/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (data?.data?.token) setToken(data.data.token);
  return data;
};

export const logout = async () => {
  const data = await apiRequest("/logout", { method: "POST" });
  setToken(null);
  return data;
};

export const getCurrentUser = () => apiRequest("/user");

export const getProfile = () => apiRequest("/profile");

export const updateProfile = (payload) =>
  apiRequest("/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const changePassword = (payload) =>
  apiRequest("/profile/password", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const uploadProfileImage = (file) => {
  const form = new FormData();
  form.append("profile_image", file);
  return apiRequest("/profile/image", { method: "POST", body: form });
};

export const getUsers = (page = 1) => apiRequest(`/admin/users?page=${page}`);

export const getUser = (id) => apiRequest(`/admin/users/${id}`);

export const deleteUser = (id) => apiRequest(`/admin/users/${id}`, { method: "DELETE" });

export const createUser = (payload) =>
  apiRequest("/admin/users", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateUser = (id, payload) =>
  apiRequest(`/admin/users/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
