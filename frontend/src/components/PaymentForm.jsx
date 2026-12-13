import { useState } from "react";
import { formatPrice } from "../utils/format";
import Alert from "./Alert";
import Button from "./Button";
import FormField from "./FormField";

export default function PaymentForm({ amount, loading, error, onPay, onBack }) {
  const [form, setForm] = useState({ name: "", card: "", expiry: "", cvv: "" });
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === "card") {
      value = value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
    }
    if (name === "expiry") {
      const digits = value.replace(/\D/g, "").slice(0, 4);
      value = digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
    }
    if (name === "cvv") value = value.replace(/\D/g, "").slice(0, 3);
    setForm({ ...form, [name]: value });
  };

  const validate = () => {
    const next = {};
    if (!form.name.trim()) next.name = "Name on card is required.";
    if (form.card.replace(/\s/g, "").length !== 16) next.card = "Enter a 16-digit card number.";

    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(form.expiry)) {
      next.expiry = "Use MM/YY.";
    } else {
      const [month, year] = form.expiry.split("/").map(Number);
      const now = new Date();
      const currentYear = now.getFullYear() % 100;
      if (year < currentYear || (year === currentYear && month < now.getMonth() + 1)) {
        next.expiry = "This card has expired.";
      }
    }
    if (form.cvv.length !== 3) next.cvv = "Enter the 3-digit CVV.";
    return next;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length === 0) onPay(); // card data stays in this component
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <Alert type="success">
        Demo payment only. Enter any test values: no card details are stored or sent to a server.
      </Alert>
      <Alert>{error}</Alert>
      <FormField label="Name on card" name="name" value={form.name}
        onChange={handleChange} error={errors.name} autoComplete="off" />
      <FormField label="Card number" name="card" placeholder="1234 5678 9012 3456" inputMode="numeric"
        value={form.card} onChange={handleChange} error={errors.card} autoComplete="off" />
      <div className="grid grid-cols-2 gap-4">
        <FormField label="Expiry" name="expiry" placeholder="MM/YY" inputMode="numeric"
          value={form.expiry} onChange={handleChange} error={errors.expiry} autoComplete="off" />
        <FormField label="CVV" name="cvv" placeholder="123" inputMode="numeric"
          value={form.cvv} onChange={handleChange} error={errors.cvv} autoComplete="off" />
      </div>
      <div className="flex gap-3">
        <Button type="submit" loading={loading} className="flex-1">
          {`Pay ${formatPrice(amount)}`}
        </Button>
        <Button type="button" variant="secondary" onClick={onBack} disabled={loading}>Back</Button>
      </div>
    </form>
  );
}