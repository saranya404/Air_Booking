import api from "../axios";

export async function getStats() {
  const { data } = await api.get("/admin/stats/");
  return data;
}

export async function getUsers(status) {
  const { data } = await api.get("/admin/users/", { params: status ? { status } : {} });
  return data;
}

export async function approveUser(id) {
  const { data } = await api.post(`/admin/users/${id}/approve/`);
  return data;
}

export async function rejectUser(id) {
  const { data } = await api.post(`/admin/users/${id}/reject/`);
  return data;
}


export async function getAdminFlights() {
  const { data } = await api.get("/admin/flights/");
  return data;
}

export async function getAdminFlight(id) {
  const { data } = await api.get(`/admin/flights/${id}/`);
  return data;
}

export async function createFlight(payload) {
  const { data } = await api.post("/admin/flights/", payload);
  return data;
}

export async function updateFlight(id, payload) {
  const { data } = await api.patch(`/admin/flights/${id}/`, payload);
  return data;
}

export async function updateFlightStatus(id, status) {
  const { data } = await api.put(`/admin/flights/${id}/status/`, { status });
  return data;
}

export async function deleteFlight(id) {
  await api.delete(`/admin/flights/${id}/`);
}

export async function getAdminBookings(flightId) {
  const { data } = await api.get("/admin/bookings/", { params: flightId ? { flight: flightId } : {} });
  return data;
}