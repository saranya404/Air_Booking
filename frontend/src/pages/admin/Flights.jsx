import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { deleteFlight, getAdminFlights, updateFlightStatus } from "../../api/admin";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import Loader from "../../components/Loader";
import StatusBadge from "../../components/StatusBadge";
import { getErrorMessage } from "../../utils/errors";
import { formatDateTime, formatPrice, formatTime } from "../../utils/format";

const STATUS_OPTIONS = [
  { value: "SCHEDULED", label: "Scheduled" },
  { value: "ON_TIME", label: "On time" },
  { value: "DELAYED", label: "Delayed" },
  { value: "CANCELLED", label: "Cancelled" },
];
const SCOPES = [
  { label: "All", value: "all" },
  { label: "Upcoming", value: "upcoming" },
  { label: "Past", value: "past" },
];

export default function Flights() {
  const location = useLocation();
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scope, setScope] = useState("upcoming");
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(() =>
    location.state?.saved ? { type: "success", text: location.state.saved } : null
  );

  useEffect(() => {
    let ignore = false;
    getAdminFlights()
      .then((data) => !ignore && setFlights(data))
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  const handleStatusChange = async (flight, newStatus) => {
    if (newStatus === flight.status) return;
    if (newStatus === "CANCELLED" && !window.confirm(`Cancel flight ${flight.flight_number}? Passengers will see it as cancelled.`)) {
      return;
    }
    setBusyId(flight.id);
    setNotice(null);
    try {
      const updated = await updateFlightStatus(flight.id, newStatus);
      setFlights((current) => current.map((f) => (f.id === updated.id ? updated : f)));
      setNotice({ type: "success", text: `${updated.flight_number} is now ${newStatus.toLowerCase().replace("_", " ")}.` });
    } catch (err) {
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (flight) => {
    if (!window.confirm(`Delete flight ${flight.flight_number}? This cannot be undone.`)) return;
    setBusyId(flight.id);
    setNotice(null);
    try {
      await deleteFlight(flight.id);
      setFlights((current) => current.filter((f) => f.id !== flight.id));
      setNotice({ type: "success", text: `${flight.flight_number} deleted.` });
    } catch (err) {
      // e.g. 409: the flight has bookings, the backend explains what to do
      setNotice({ type: "error", text: getErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  };

  const now = new Date();
  const visible = flights.filter((f) => {
    if (scope === "upcoming") return new Date(f.departure_time) > now;
    if (scope === "past") return new Date(f.departure_time) <= now;
    return true;
  });

  const scopeClass = (active) =>
    `rounded-full px-3 py-1 text-sm font-medium transition ${
      active ? "bg-blue-600 text-white" : "border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
    }`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {SCOPES.map((s) => (
            <button key={s.value} className={scopeClass(scope === s.value)} onClick={() => setScope(s.value)}>
              {s.label}
            </button>
          ))}
        </div>
        <Link to="/admin/flights/new"
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700">
          Add flight
        </Link>
      </div>

      {notice && <Alert type={notice.type}>{notice.text}</Alert>}
      <Alert>{error}</Alert>

      {loading ? (
        <Loader text="Loading flights..." />
      ) : visible.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          No {scope === "all" ? "" : scope} flights. Use "Add flight" to create one.
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-500">{visible.length} flight{visible.length === 1 ? "" : "s"}</p>
          {visible.map((flight) => {
            const busy = busyId === flight.id;
            const booked = flight.total_seats - flight.available_seats;
            return (
              <div key={flight.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{flight.flight_number}</p>
                      <StatusBadge status={flight.status} />
                    </div>
                    <p className="text-sm text-slate-600">{flight.airline} · {flight.origin} → {flight.destination}</p>
                    <p className="text-xs text-slate-500">
                      {formatDateTime(flight.departure_time)} to {formatTime(flight.arrival_time)}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="font-semibold">{formatPrice(flight.price)}</p>
                    <p className="text-slate-500">{booked} of {flight.total_seats} seats booked</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                  <label htmlFor={`status-${flight.id}`} className="sr-only">Flight status</label>
                  <select id={`status-${flight.id}`} value={flight.status} disabled={busy}
                    onChange={(e) => handleStatusChange(flight, e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60">
                    {STATUS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <Link to={`/admin/flights/${flight.id}/edit`}
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
                    Edit
                  </Link>
                  <Link to={`/admin/bookings?flight=${flight.id}`}
                    className="text-sm font-medium text-blue-600 hover:text-blue-700">
                    Bookings
                  </Link>
                  <Button variant="danger" className="ml-auto" disabled={busy} onClick={() => handleDelete(flight)}>
                    Delete
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}