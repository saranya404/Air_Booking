import { useEffect, useState } from "react";
import { getLiveStatus } from "../api/flights";
import { formatTime } from "../utils/format";
import StatusBadge from "./StatusBadge";

const POLL_MS = 60000;
const LIVE_LABELS = { scheduled: "Scheduled", "en-route": "In the air", landed: "Landed" };

// AirLabs gives UTC times; accept "YYYY-MM-DD HH:MM" or ISO and ignore anything unparseable
function parseUtc(value) {
  if (!value || typeof value !== "string") return null;
  const date = new Date(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export default function LiveStatus({ flightId }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    let ignore = false;

    const load = async () => {
      try {
        const result = await getLiveStatus(flightId);
        if (ignore) return;
        setData(result);
        setFailed(false);
        setUpdatedAt(new Date());
      } catch {
        if (!ignore) setFailed(true);
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    load();
    const timer = setInterval(() => {
      if (!document.hidden) load(); // don't poll while the tab is in the background
    }, POLL_MS);

    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, [flightId]);

  if (loading) return <p className="text-sm text-slate-500">Checking flight status...</p>;

  if (!data) {
    return <p className="text-sm text-slate-500">Flight status is unavailable right now. We'll keep trying.</p>;
  }

  const { live } = data;
  const departure = live.available ? parseUtc(live.estimated_departure_utc) : null;
  const arrival = live.available ? parseUtc(live.estimated_arrival_utc) : null;
  const hasPosition = live.available && typeof live.latitude === "number" && typeof live.longitude === "number";

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
      <div className="flex items-center justify-between">
        <span className="font-medium text-slate-700">Flight status</span>
        <StatusBadge status={data.status} />
      </div>

      {live.available ? (
        <div className="mt-3 space-y-1 border-t border-slate-200 pt-3">
          <p className="font-medium text-slate-800">
            Live tracking: {LIVE_LABELS[live.status] || live.status || "Unknown"}
          </p>
          {departure && <p className="text-slate-600">Estimated departure: {formatTime(departure)}</p>}
          {arrival && <p className="text-slate-600">Estimated arrival: {formatTime(arrival)}</p>}
          {hasPosition && (
            <a
              href={`https://www.openstreetmap.org/?mlat=${live.latitude}&mlon=${live.longitude}#map=6/${live.latitude}/${live.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-medium text-blue-600 hover:text-blue-700"
            >
              View position on map
            </a>
          )}
          <p className="text-xs text-slate-400">Source: {live.source}</p>
        </div>
      ) : (
        <p className="mt-3 border-t border-slate-200 pt-3 text-slate-500">{live.message}</p>
      )}

      <p className="mt-3 text-xs text-slate-400">
        {failed ? "Could not refresh. Showing the last known status." : `Updated ${formatTime(updatedAt)}`}
      </p>
    </div>
  );
}