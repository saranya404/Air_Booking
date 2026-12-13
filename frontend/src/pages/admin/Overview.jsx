import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getStats } from "../../api/admin";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import Loader from "../../components/Loader";
import { getErrorMessage } from "../../utils/errors";
import { formatPrice } from "../../utils/format";

function StatCard({ label, value, to, highlight = false }) {
  const card = (
    <div
      className={`rounded-xl border p-4 shadow-sm ${
        highlight ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white"
      }`}
    >
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
  return to ? (
    <Link to={to} className="block transition hover:opacity-80">{card}</Link>
  ) : (
    card
  );
}

function Section({ title, children }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{children}</div>
    </section>
  );
}

export default function Overview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    getStats()
      .then((data) => {
        if (ignore) return;
        setStats(data);
        setError("");
      })
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const handleRefresh = () => {
    setLoading(true);
    setReloadKey((key) => key + 1);
  };

  if (loading) return <Loader text="Loading statistics..." />;
  if (error) {
    return (
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <Button variant="secondary" onClick={handleRefresh}>Try again</Button>
      </div>
    );
  }

  const { users, flights, bookings } = stats;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">A snapshot of users, flights and bookings.</p>
        <Button variant="secondary" onClick={handleRefresh}>Refresh</Button>
      </div>

      <Section title="Users">
        <StatCard label="Total users" value={users.total} to="/admin/users" />
        <StatCard
          label="Pending approval"
          value={users.pending}
          to="/admin/users?status=PENDING"
          highlight={users.pending > 0}
        />
        <StatCard label="Approved" value={users.approved} to="/admin/users?status=APPROVED" />
        <StatCard label="Rejected" value={users.rejected} to="/admin/users?status=REJECTED" />
      </Section>

      <Section title="Flights">
        <StatCard label="Total flights" value={flights.total} />
        <StatCard label="Upcoming" value={flights.upcoming} />
        <StatCard label="Delayed" value={flights.delayed} />
        <StatCard label="Cancelled" value={flights.cancelled} />
      </Section>

      <Section title="Bookings">
        <StatCard label="Confirmed bookings" value={bookings.total} />
        <StatCard label="Seats sold" value={bookings.seats_sold} />
        <StatCard label="Revenue" value={formatPrice(bookings.revenue)} />
      </Section>
    </div>
  );
}