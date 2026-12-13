import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getAdminBookings, getAdminFlights } from "../../api/admin";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import StatusBadge from "../../components/StatusBadge";
import { getErrorMessage } from "../../utils/errors";
import { formatDateTime, formatPrice } from "../../utils/format";

export default function Bookings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawFlight = searchParams.get("flight") || "";
  const flightId = /^\d+$/.test(rawFlight) ? rawFlight : "";

  const [flights, setFlights] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Flights for the filter dropdown (the page still works if this fails)
  useEffect(() => {
    let ignore = false;
    getAdminFlights()
      .then((data) => !ignore && setFlights(data))
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    getAdminBookings(flightId)
      .then((data) => {
        if (ignore) return;
        setBookings(data);
        setError("");
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [flightId]);

  const handleFilter = (e) => {
    const value = e.target.value;
    setLoading(true);
    setSearchParams(value ? { flight: value } : {});
  };

  const confirmed = bookings.filter((b) => b.status === "CONFIRMED");
  const seatsSold = confirmed.reduce((sum, b) => sum + b.seats_booked, 0);
  const revenue = confirmed.reduce((sum, b) => sum + Number(b.total_amount), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <label htmlFor="flight-filter" className="mb-1 block text-sm font-medium text-slate-700">
            Filter by flight
          </label>
          <select id="flight-filter" value={flightId} onChange={handleFilter}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All flights</option>
            {flights.map((f) => (
              <option key={f.id} value={f.id}>
                {f.flight_number} · {f.origin} → {f.destination} · {formatDateTime(f.departure_time)}
              </option>
            ))}
          </select>
        </div>
        {!loading && !error && (
          <p className="text-sm text-slate-600">
            {confirmed.length} confirmed · {seatsSold} seats · <span className="font-semibold">{formatPrice(revenue)}</span>
          </p>
        )}
      </div>

      <Alert>{error}</Alert>

      {loading ? (
        <Loader text="Loading bookings..." />
      ) : bookings.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          No bookings found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Passenger</th>
                <th className="px-4 py-3 font-medium">Flight</th>
                <th className="px-4 py-3 font-medium">Seats</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Booked on</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-medium tracking-wider">{b.booking_reference}</td>
                  <td className="px-4 py-3">
                    <p>{b.user_name || "(no name)"}</p>
                    <p className="text-xs text-slate-500">{b.user_email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{b.flight.flight_number}</p>
                    <p className="text-xs text-slate-500">{b.flight.origin} → {b.flight.destination}</p>
                  </td>
                  <td className="px-4 py-3">{b.seats_booked}</td>
                  <td className="px-4 py-3">{formatPrice(b.total_amount)}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <StatusBadge status={b.status} />
                      <StatusBadge status={b.payment_status} />
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{formatDateTime(b.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}