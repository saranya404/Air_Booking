import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyBookings } from "../api/bookings";
import Alert from "../components/Alert";
import Button from "../components/Button";
import FlightRoute from "../components/FlightRoute";
import LiveStatus from "../components/LiveStatus";
import Loader from "../components/Loader";
import StatusBadge from "../components/StatusBadge";
import { getErrorMessage } from "../utils/errors";
import { formatPrice } from "../utils/format";

const REFRESH_MS = 60000;

const isUpcoming = (booking) =>
  booking.status === "CONFIRMED" && new Date(booking.flight.departure_time) > new Date();

function TripCard({ booking }) {
  const [showLive, setShowLive] = useState(false);
  const { flight } = booking;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-500">
            {flight.airline} · {flight.flight_number}
          </p>
          <p className="font-semibold tracking-wider">{booking.booking_reference}</p>
        </div>
        <div className="flex gap-2">
          <StatusBadge status={flight.status} />
          <StatusBadge status={booking.status} />
        </div>
      </div>

      {flight.status === "CANCELLED" && (
        <div className="mb-3">
          <Alert>This flight has been cancelled.</Alert>
        </div>
      )}

      <FlightRoute flight={flight} />

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-sm text-slate-600">
          {booking.seats_booked} seat{booking.seats_booked > 1 ? "s" : ""} ·{" "}
          <span className="font-medium text-slate-900">{formatPrice(booking.total_amount)}</span>
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setShowLive(!showLive)}>
            {showLive ? "Hide live status" : "Live status"}
          </Button>
          <Link
            to={`/bookings/${booking.id}`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Details
          </Link>
        </div>
      </div>

      {showLive && (
        <div className="mt-4">
          <LiveStatus flightId={flight.id} />
        </div>
      )}
    </div>
  );
}

export default function MyTrips() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("upcoming");

  useEffect(() => {
    let ignore = false;

    const load = async (silent) => {
      try {
        const data = await getMyBookings();
        if (ignore) return;
        setBookings(data);
        setError("");
      } catch (err) {
        if (!ignore && !silent) setError(getErrorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    load(false);
    const timer = setInterval(() => {
      if (!document.hidden) load(true); // quiet refresh keeps flight statuses current
    }, REFRESH_MS);

    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, []);

  const byDeparture = (a, b) => new Date(a.flight.departure_time) - new Date(b.flight.departure_time);
  const upcoming = bookings.filter(isUpcoming).sort(byDeparture);
  const past = bookings.filter((b) => !isUpcoming(b)).sort((a, b) => byDeparture(b, a));
  const visible = tab === "upcoming" ? upcoming : past;

  const tabClass = (name) =>
    `border-b-2 px-1 pb-2 text-sm font-medium transition ${
      tab === name
        ? "border-blue-600 text-blue-600"
        : "border-transparent text-slate-500 hover:text-slate-800"
    }`;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">My Trips</h1>
        <p className="mt-1 text-sm text-slate-500">Your bookings and the latest status of each flight.</p>
      </div>

      <div className="flex gap-6 border-b border-slate-200">
        <button className={tabClass("upcoming")} onClick={() => setTab("upcoming")}>
          Upcoming ({upcoming.length})
        </button>
        <button className={tabClass("past")} onClick={() => setTab("past")}>
          Past ({past.length})
        </button>
      </div>

      <Alert>{error}</Alert>

      {loading ? (
        <Loader text="Loading your trips..." />
      ) : visible.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          {tab === "upcoming" ? (
            <>
              No upcoming trips yet.{" "}
              <Link to="/dashboard" className="font-medium text-blue-600 hover:text-blue-700">
                Find a flight
              </Link>
            </>
          ) : (
            "No past trips yet."
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((booking) => (
            <TripCard key={booking.id} booking={booking} />
          ))}
        </div>
      )}
    </div>
  );
}