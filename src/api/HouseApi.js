import { apiRequest } from "./Api";

export const getHouses = () => apiRequest("/house");

export const getHouse = (id) => apiRequest(`/house/${id}`);

export const createHouse = (payload) =>
  apiRequest("/house", {
    method: "POST",
    body: JSON.stringify(payload),
  });

export const updateHouse = (id, payload) =>
  apiRequest(`/house/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const deleteHouse = (id) =>
  apiRequest(`/house/${id}`, { method: "DELETE" });
