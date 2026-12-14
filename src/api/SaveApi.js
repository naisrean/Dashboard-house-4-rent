import { apiRequest } from "./Api";

export const getSavedPosts = (page = 1) => apiRequest(`/saves?page=${page}`);

export const savePost = (housePostId) =>
  apiRequest("/saves", {
    method: "POST",
    body: JSON.stringify({ house_post_id: housePostId }),
  });

export const getSavedPost = (id) => apiRequest(`/saves/${id}`);

export const unsavePost = (id) =>
  apiRequest(`/saves/${id}`, { method: "DELETE" });
