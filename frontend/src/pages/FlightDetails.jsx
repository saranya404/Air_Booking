import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createBooking } from "../api/bookings";
import { getFlight } from "../api/flights";
import Alert from "../components/Alert";
import Button from "../components/Button";
import FlightRoute from "../components/FlightRoute";
import Loader from "../components/Loader";
import PaymentForm from "../components/PaymentForm";
import StatusBadge from "../components/StatusBadge";
import { getErrorMessage } from "../utils/errors";
import { formatPrice, isBookable } from "../utils/format";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default function FlightDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [flight, setFlight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [seats, setSeats] = useState(1);
  const [step, setStep] = useState("select"); // "select" or "payment"
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");

  useEffect(() => {
    let ignore = false;
    getFlight(id)
      .then((data) => !ignore && setFlight(data))
      .catch((err) => {
        if (ignore) return;
        setLoadError(err.response?.status === 404 ? "Flight not found." : getErrorMessage(err));
      })
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) return <Loader text="Loading flight..." />;

  if (loadError) {
    return (
      <div className="space-y-4">
        <Alert>{loadError}</Alert>
        <Link to="/dashboard" className="text-sm font-medium text-blue-600 hover:text-blue-700">
          Back to flights
        </Link>
      </div>
    );
  }

  const bookable = isBookable(flight);
  const maxSeats = Math.min(9, flight.available_seats);
  const total = Number(flight.price) * seats; // display only; the server calculates the real amount

  const handlePay = async () => {
    setPayError("");
    setPaying(true);
    try {
      await delay(1200); // simulates the payment gateway taking a moment
      const booking = await createBooking(flight.id, seats);
      navigate(`/bookings/${booking.id}`, { state: { justBooked: true } });
    } catch (err) {
      setPayError(getErrorMessage(err));
      if (err.response?.status === 409) {
        // Someone else took the seats: reload availability and go back to seat selection
        try {
          const fresh = await getFlight(flight.id);
          setFlight(fresh);
          setSeats(Math.max(1, Math.min(seats, fresh.available_seats)));
          setStep("select");
        } catch {
          /* keep the error message shown */
        }
      }
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/dashboard" className="text-sm font-medium text-blue-600 hover:text-blue-700">
        &larr; Back to flights
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-sm text-slate-600">
            <span className="font-medium text-slate-900">{flight.airline}</span> · {flight.flight_number}
          </p>
          <StatusBadge status={flight.status} />
        </div>
        <FlightRoute flight={flight} />
        <div className="mt-5 flex justify-between border-t border-slate-100 pt-4 text-sm">
          <span className="text-slate-500">Price per person</span>
          <span className="font-semibold">{formatPrice(flight.price)}</span>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-slate-500">Seats available</span>
          <span className="font-semibold">{flight.available_seats}</span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        {!bookable ? (
          <Alert>
            {flight.status === "CANCELLED"
              ? "This flight has been cancelled and cannot be booked."
              : flight.available_seats === 0
              ? "This flight is sold out."
              : "This flight has already departed."}
          </Alert>
        ) : step === "select" ? (
          <div className="space-y-4">
            <Alert>{payError}</Alert>
            <h2 className="text-lg font-semibold">Book this flight</h2>
            <div>
              <label htmlFor="seats" className="mb-1 block text-sm font-medium text-slate-700">
                Number of seats
              </label>
              <select
                id="seats"
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
              >
                {Array.from({ length: maxSeats }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-4">
              <span className="text-sm text-slate-500">Total</span>
              <span className="text-lg font-semibold">{formatPrice(total)}</span>
            </div>
            <Button className="w-full" onClick={() => { setPayError(""); setStep("payment"); }}>
              Continue to payment
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Payment</h2>
            <p className="text-sm text-slate-500">
              {seats} seat{seats > 1 ? "s" : ""} on {flight.flight_number} ({flight.origin} to {flight.destination})
            </p>
            <PaymentForm amount={total} loading={paying} error={payError}
              onPay={handlePay} onBack={() => setStep("select")} />
          </div>
        )}
      </div>
    </div>
  );
}