import api from "../axios";

export async function searchFlights(filters) {
  const params = { seats: filters.seats };
  if (filters.origin) params.origin = filters.origin;
  if (filters.destination) params.destination = filters.destination;
  if (filters.date) params.date = filters.date;
  const { data } = await api.get("/flights/search/", { params });
  return data;
}

export async function getFlight(id) {
  const { data } = await api.get(`/flights/${id}/`);
  return data;
}

export async function getLiveStatus(id) {
  const { data } = await api.get(`/flights/${id}/live-status/`);
  return data;
}