import { useEffect, useState } from "react";
import { searchFlights } from "../api/flights";
import Alert from "../components/Alert";
import Button from "../components/Button";
import FlightCard from "../components/FlightCard";
import FormField from "../components/FormField";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../utils/errors";
import { todayISO } from "../utils/format";

const INITIAL_FILTERS = { origin: "", destination: "", date: "", seats: "1" };

export default function UserDashboard() {
  const { user } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [errors, setErrors] = useState({});
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // First load: show all upcoming flights
  useEffect(() => {
    let ignore = false;
    searchFlights(INITIAL_FILTERS)
      .then((data) => !ignore && setFlights(data))
      .catch((err) => !ignore && setError(getErrorMessage(err)))
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, []);

  const runSearch = async (activeFilters) => {
    setLoading(true);
    setError("");
    try {
      setFlights(await searchFlights(activeFilters));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const isAirport = name === "origin" || name === "destination";
    setFilters({ ...filters, [name]: isAirport ? value.toUpperCase() : value });
  };

  const validate = () => {
    const next = {};
    if (filters.origin && !/^[A-Z]{3}$/.test(filters.origin)) next.origin = "Use a 3-letter airport code.";
    if (filters.destination && !/^[A-Z]{3}$/.test(filters.destination)) next.destination = "Use a 3-letter airport code.";
    if (filters.origin && filters.origin === filters.destination) next.destination = "Must differ from origin.";
    const seats = Number(filters.seats);
    if (!Number.isInteger(seats) || seats < 1 || seats > 9) next.seats = "Choose 1 to 9 seats.";
    return next;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length === 0) runSearch(filters);
  };

  const handleClear = () => {
    setFilters(INITIAL_FILTERS);
    setErrors({});
    runSearch(INITIAL_FILTERS);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Find your flight</h1>
        <p className="mt-1 text-sm text-slate-500">Hello, {user.first_name || user.email}. Where are you headed?</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FormField label="From" name="origin" placeholder="COK" maxLength={3}
            value={filters.origin} onChange={handleChange} error={errors.origin} />
          <FormField label="To" name="destination" placeholder="BLR" maxLength={3}
            value={filters.destination} onChange={handleChange} error={errors.destination} />
          <FormField label="Date" name="date" type="date" min={todayISO()}
            value={filters.date} onChange={handleChange} error={errors.date} />
          <FormField label="Seats needed" name="seats" type="number" min={1} max={9}
            value={filters.seats} onChange={handleChange} error={errors.seats} />
        </div>
        <div className="mt-4 flex gap-3">
          <Button type="submit" loading={loading}>Search</Button>
          <Button type="button" variant="secondary" onClick={handleClear} disabled={loading}>Clear</Button>
        </div>
      </form>

      <Alert>{error}</Alert>

      {loading ? (
        <Loader text="Finding flights..." />
      ) : flights.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
          No flights match your search. Try different airports, another date or fewer seats.
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-slate-500">{flights.length} flight{flights.length === 1 ? "" : "s"} found</p>
          {flights.map((flight) => (
            <FlightCard key={flight.id} flight={flight} />
          ))}
        </div>
      )}
    </div>
  );
}