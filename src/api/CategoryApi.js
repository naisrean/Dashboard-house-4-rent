import { apiRequest } from "./Api";

export const getCategories = () => apiRequest("/category");

export const getCategory = (id) => apiRequest(`/category/${id}`);

export const createCategory = (payload) =>
  apiRequest("/category", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateCategory = (id, payload) =>
  apiRequest(`/category/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteCategory = (id) =>
  apiRequest(`/category/${id}`, { method: "DELETE" });
