import { formatDate, formatDuration, formatTime } from "../utils/format";

export default function FlightRoute({ flight }) {
  return (
    <div className="flex items-center gap-3 sm:gap-4">
      <div>
        <p className="text-xl font-semibold">{flight.origin}</p>
        <p className="text-sm text-slate-700">{formatTime(flight.departure_time)}</p>
        <p className="text-xs text-slate-500">{formatDate(flight.departure_time)}</p>
      </div>
      <div className="flex min-w-16 flex-1 flex-col items-center text-xs text-slate-500">
        <span>{formatDuration(flight.departure_time, flight.arrival_time)}</span>
        <div className="my-1 h-px w-full bg-slate-300" />
      </div>
      <div className="text-right">
        <p className="text-xl font-semibold">{flight.destination}</p>
        <p className="text-sm text-slate-700">{formatTime(flight.arrival_time)}</p>
        <p className="text-xs text-slate-500">{formatDate(flight.arrival_time)}</p>
      </div>
    </div>
  );
}