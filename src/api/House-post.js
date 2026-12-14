import { apiRequest } from "./Api";

const buildHousePostForm = (payload = {}) => {
  const form = new FormData();
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    if (key === "location" && typeof value === "object" && !(value instanceof File)) {
      Object.entries(value).forEach(([lk, lv]) => {
        if (lv !== undefined && lv !== null && lv !== "") form.append(`location[${lk}]`, lv);
      });
      return;
    }
    if (key === "images" && Array.isArray(value)) {
      value.forEach((file) => {
        if (file) form.append("images[]", file);
      });
      return;
    }
    form.append(key, value);
  });
  return form;
};

export const getMyHousePosts = (page = 1) =>
  apiRequest(`/house-posts?page=${page}`);

export const getHousePost = (id) => apiRequest(`/house-posts/${id}`);

export const createHousePost = (payload) =>
  apiRequest("/house-posts", {
    method: "POST",
    body: buildHousePostForm(payload),
  });

export const updateHousePost = (id, payload) =>
  apiRequest(`/house-posts/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteHousePost = (id) =>
  apiRequest(`/house-posts/${id}`, { method: "DELETE" });

export const uploadHousePostImages = (id, images = []) => {
  const form = new FormData();
  images.forEach((file) => form.append("images[]", file));
  return apiRequest(`/house-posts/${id}/images`, { method: "POST", body: form });
};

export const deleteHousePostImage = (imageId) =>
  apiRequest(`/house-posts/images/${imageId}`, { method: "DELETE" });
