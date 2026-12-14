import { apiRequest } from "./Api";

export const getLocations = () => apiRequest("/location");

export const getLocation = (id) => apiRequest(`/location/${id}`);

export const createLocation = (payload) =>
  apiRequest("/location", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateLocation = (id, payload) =>
  apiRequest(`/location/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteLocation = (id) =>
  apiRequest(`/location/${id}`, { method: "DELETE" });
