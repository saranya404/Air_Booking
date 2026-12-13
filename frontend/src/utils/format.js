const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatPrice = (value) => inr.format(Number(value));

export const formatTime = (iso) =>
  new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
  });

export const formatDateTime = (iso) => `${formatDate(iso)}, ${formatTime(iso)}`;

export function formatDuration(start, end) {
  const minutes = Math.round((new Date(end) - new Date(start)) / 60000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

// Today as YYYY-MM-DD in the user's local time zone (for the date input's min)
export const todayISO = () => new Date().toLocaleDateString("en-CA");

// Same rules the backend enforces; the backend remains the real check
export function isBookable(flight) {
  return (
    flight.status !== "CANCELLED" &&
    flight.available_seats > 0 &&
    new Date(flight.departure_time) > new Date()
  );
  
}
// ISO string from the API -> value for <input type="datetime-local"> in the browser's time zone
export function toDateTimeInput(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}