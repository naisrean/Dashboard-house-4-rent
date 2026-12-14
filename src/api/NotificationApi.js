import { apiRequest } from "./Api";

export const getNotifications = (params = {}) => {
  const query = new URLSearchParams();
  if (params.is_read !== undefined && params.is_read !== "") query.set("is_read", params.is_read);
  if (params.page) query.set("page", params.page);
  const qs = query.toString();
  return apiRequest(`/notifications${qs ? `?${qs}` : ""}`);
};

export const getUnreadNotificationCount = () =>
  apiRequest("/notifications/unread-count");

export const getNotification = (id) => apiRequest(`/notifications/${id}`);

export const markNotificationAsRead = (id) =>
  apiRequest(`/notifications/${id}/read`, { method: "POST" });

export const markAllNotificationsAsRead = () =>
  apiRequest("/notifications/read-all", { method: "POST" });

export const deleteNotification = (id) =>
  apiRequest(`/notifications/${id}`, { method: "DELETE" });
