import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { getBooking } from "../api/bookings";
import Alert from "../components/Alert";
import FlightRoute from "../components/FlightRoute";
import Loader from "../components/Loader";
import StatusBadge from "../components/StatusBadge";
import { getErrorMessage } from "../utils/errors";
import { formatDateTime, formatPrice } from "../utils/format";
import LiveStatus from "../components/LiveStatus";

export default function BookingDetails() {
  const { id } = useParams();
  const justBooked = useLocation().state?.justBooked;
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    getBooking(id)
      .then((data) => !ignore && setBooking(data))
      .catch((err) => {
        if (ignore) return;
        setError(err.response?.status === 404 ? "Booking not found." : getErrorMessage(err));
      })
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) return <Loader text="Loading booking..." />;

  if (error) {
    return (
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <Link to="/dashboard" className="text-sm font-medium text-blue-600 hover:text-blue-700">
          Back to flights
        </Link>
      </div>
      
    );
  }

  const { flight } = booking;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {justBooked && <Alert type="success">Payment successful. Your booking is confirmed.</Alert>}

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Booking reference</p>
            <p className="text-2xl font-semibold tracking-wider">{booking.booking_reference}</p>
          </div>
          <div className="flex gap-2">
            <StatusBadge status={booking.status} />
            <StatusBadge status={booking.payment_status} />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <p className="mb-3 text-sm text-slate-600">
            <span className="font-medium text-slate-900">{flight.airline}</span> · {flight.flight_number}
          </p>
          <FlightRoute flight={flight} />
        </div>
        <LiveStatus flightId={flight.id} />

        <dl className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-500">Seats</dt>
            <dd className="font-medium">{booking.seats_booked}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Total paid</dt>
            <dd className="font-semibold">{formatPrice(booking.total_amount)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-500">Booked on</dt>
            <dd className="font-medium">{formatDateTime(booking.created_at)}</dd>
          </div>
        </dl>
      </div>

      <div className="flex gap-6">
  <Link to="/my-trips" className="text-sm font-medium text-blue-600 hover:text-blue-700">
    &larr; My Trips
  </Link>
  <Link to="/dashboard" className="text-sm font-medium text-blue-600 hover:text-blue-700">
    Find more flights
  </Link>
</div>
    </div>
    
  );
}