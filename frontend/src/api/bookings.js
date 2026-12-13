import api from "../axios";

export async function createBooking(flightId, seats) {
  const { data } = await api.post("/bookings/", { flight: flightId, seats });
  return data;
}

export async function getBooking(id) {
  const { data } = await api.get(`/bookings/${id}/`);
  return data;
}


export async function getMyBookings() {
  const { data } = await api.get("/bookings/");
  return data;
}