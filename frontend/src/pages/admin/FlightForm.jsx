import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createFlight, getAdminFlight, updateFlight } from "../../api/admin";
import Alert from "../../components/Alert";
import Button from "../../components/Button";
import FormField from "../../components/FormField";
import Loader from "../../components/Loader";
import { getErrorMessage, getFieldErrors } from "../../utils/errors";
import { toDateTimeInput } from "../../utils/format";

const EMPTY = {
  flight_number: "", airline: "", origin: "", destination: "",
  departure_time: "", arrival_time: "", price: "", total_seats: "",
};
const UPPERCASE_FIELDS = ["flight_number", "origin", "destination"];

export default function FlightForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [booked, setBooked] = useState(0);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(isEdit);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let ignore = false;
    getAdminFlight(id)
      .then((flight) => {
        if (ignore) return;
        setForm({
          flight_number: flight.flight_number,
          airline: flight.airline,
          origin: flight.origin,
          destination: flight.destination,
          departure_time: toDateTimeInput(flight.departure_time),
          arrival_time: toDateTimeInput(flight.arrival_time),
          price: String(flight.price),
          total_seats: String(flight.total_seats),
        });
        setBooked(flight.total_seats - flight.available_seats);
      })
      .catch((err) => {
        if (ignore) return;
        setLoadFailed(true);
        setServerError(err.response?.status === 404 ? "Flight not found." : getErrorMessage(err));
      })
      .finally(() => !ignore && setLoading(false));
    return () => {
      ignore = true;
    };
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: UPPERCASE_FIELDS.includes(name) ? value.toUpperCase() : value });
  };

  const validate = () => {
    const next = {};
    if (!/^[A-Z0-9]{2,8}$/.test(form.flight_number)) next.flight_number = "Use letters and digits, e.g. AI501.";
    if (!form.airline.trim()) next.airline = "Airline is required.";
    if (!/^[A-Z]{3}$/.test(form.origin)) next.origin = "Use a 3-letter airport code.";
    if (!/^[A-Z]{3}$/.test(form.destination)) next.destination = "Use a 3-letter airport code.";
    else if (form.origin === form.destination) next.destination = "Must differ from origin.";
    if (!form.departure_time) next.departure_time = "Departure time is required.";
    if (!form.arrival_time) next.arrival_time = "Arrival time is required.";
    else if (form.departure_time && new Date(form.arrival_time) <= new Date(form.departure_time)) {
      next.arrival_time = "Arrival must be after departure.";
    }
    if (!form.price || !(Number(form.price) >= 1)) next.price = "Enter a price of at least 1.";
    const seats = Number(form.total_seats);
    if (!Number.isInteger(seats) || seats < 1) next.total_seats = "Enter a whole number of at least 1.";
    else if (isEdit && seats < booked) next.total_seats = `Must be at least ${booked} (seats already booked).`;
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const payload = {
      flight_number: form.flight_number.trim(),
      airline: form.airline.trim(),
      origin: form.origin,
      destination: form.destination,
      departure_time: new Date(form.departure_time).toISOString(),
      arrival_time: new Date(form.arrival_time).toISOString(),
      price: Number(form.price).toFixed(2),
      total_seats: Number(form.total_seats),
    };

    setSaving(true);
    try {
      if (isEdit) await updateFlight(id, payload);
      else await createFlight(payload);
      navigate("/admin/flights", {
        state: { saved: `Flight ${payload.flight_number} ${isEdit ? "updated" : "created"}.` },
      });
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setServerError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader text="Loading flight..." />;

  if (loadFailed) {
    return (
      <div className="space-y-4">
        <Alert>{serverError}</Alert>
        <Link to="/admin/flights" className="text-sm font-medium text-blue-600 hover:text-blue-700">
          Back to flights
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold">{isEdit ? "Edit flight" : "Add a flight"}</h2>
      <p className="mb-5 mt-1 text-sm text-slate-500">
        Use the IATA flight number (airline code plus number, e.g. AI501) so live tracking can find it.
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert>{serverError}</Alert>
        <Alert>{errors.non_field_errors}</Alert>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Flight number" name="flight_number" placeholder="AI501" maxLength={10}
            value={form.flight_number} onChange={handleChange} error={errors.flight_number} />
          <FormField label="Airline" name="airline" placeholder="Air India"
            value={form.airline} onChange={handleChange} error={errors.airline} />
          <FormField label="From (airport code)" name="origin" placeholder="COK" maxLength={3}
            value={form.origin} onChange={handleChange} error={errors.origin} />
          <FormField label="To (airport code)" name="destination" placeholder="BLR" maxLength={3}
            value={form.destination} onChange={handleChange} error={errors.destination} />
          <FormField label="Departure" name="departure_time" type="datetime-local"
            value={form.departure_time} onChange={handleChange} error={errors.departure_time} />
          <FormField label="Arrival" name="arrival_time" type="datetime-local"
            value={form.arrival_time} onChange={handleChange} error={errors.arrival_time} />
          <FormField label="Price per seat (INR)" name="price" type="number" min={1} step="0.01"
            value={form.price} onChange={handleChange} error={errors.price} />
          <FormField label="Total seats" name="total_seats" type="number" min={1} step={1}
            value={form.total_seats} onChange={handleChange} error={errors.total_seats} />
        </div>

        {isEdit && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
            {booked} seat{booked === 1 ? " is" : "s are"} already booked. Available seats are recalculated
            automatically when you change the total.
          </p>
        )}

        <div className="flex gap-3">
          <Button type="submit" loading={saving}>{isEdit ? "Save changes" : "Create flight"}</Button>
          <Button type="button" variant="secondary" disabled={saving} onClick={() => navigate("/admin/flights")}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}