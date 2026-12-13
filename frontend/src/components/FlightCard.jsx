import { Link } from "react-router-dom";
import { formatPrice } from "../utils/format";
import FlightRoute from "./FlightRoute";
import StatusBadge from "./StatusBadge";

export default function FlightCard({ flight }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-slate-600">
          <span className="font-medium text-slate-900">{flight.airline}</span> · {flight.flight_number}
        </p>
        <StatusBadge status={flight.status} />
      </div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="sm:w-3/5">
          <FlightRoute flight={flight} />
        </div>
        <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
          <div className="sm:text-right">
            <p className="text-lg font-semibold">{formatPrice(flight.price)}</p>
            <p className="text-xs text-slate-500">per person · {flight.available_seats} seats left</p>
          </div>
          <Link
            to={`/flights/${flight.id}`}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            View
          </Link>
        </div>
      </div>
    </div>
  );
}