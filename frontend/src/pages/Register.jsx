import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import api from "../axios";
import Alert from "../components/Alert";
import Button from "../components/Button";
import FormField from "../components/FormField";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage, getFieldErrors } from "../utils/errors";

const initialForm = {
  first_name: "", last_name: "", username: "", email: "",
  phone: "", password: "", confirm_password: "",
};

export default function Register() {
  const { user } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    const next = {};
    if (!form.first_name.trim()) next.first_name = "First name is required.";
    if (!form.last_name.trim()) next.last_name = "Last name is required.";
    if (!form.username.trim()) next.username = "Username is required.";
    if (!form.email.trim()) next.email = "Email is required.";
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Enter a valid email address.";
    if (form.phone && !/^\d{10}$/.test(form.phone)) next.phone = "Enter a 10-digit phone number.";
    if (form.password.length < 8) next.password = "Password must be at least 8 characters.";
    if (form.confirm_password !== form.password) next.confirm_password = "Passwords do not match.";
    return next;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      const { data } = await api.post("/auth/register/", form);
      setSuccess(data.message);
      setForm(initialForm);
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setServerError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Registration received</h1>
        <Alert type="success">{success}</Alert>
        <p className="text-sm text-slate-500">
          You will get an email once an admin approves your account. After that you can log in.
        </p>
        <Link to="/login" className="text-sm font-medium text-blue-600 hover:text-blue-700">
          Go to login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold">Create your account</h1>
      <p className="mb-5 mt-1 text-sm text-slate-500">
        New accounts are reviewed by an admin before you can log in.
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Alert>{serverError}</Alert>
        <Alert>{errors.non_field_errors}</Alert>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="First name" name="first_name" value={form.first_name}
            onChange={handleChange} error={errors.first_name} />
          <FormField label="Last name" name="last_name" value={form.last_name}
            onChange={handleChange} error={errors.last_name} />
        </div>
        <FormField label="Username" name="username" value={form.username}
          onChange={handleChange} error={errors.username} autoComplete="username" />
        <FormField label="Email" name="email" type="email" value={form.email}
          onChange={handleChange} error={errors.email} autoComplete="email" />
        <FormField label="Phone (optional)" name="phone" value={form.phone}
          onChange={handleChange} error={errors.phone} inputMode="numeric" />
        <FormField label="Password" name="password" type="password" value={form.password}
          onChange={handleChange} error={errors.password} autoComplete="new-password" />
        <FormField label="Confirm password" name="confirm_password" type="password"
          value={form.confirm_password} onChange={handleChange}
          error={errors.confirm_password} autoComplete="new-password" />
        <Button type="submit" loading={loading} className="w-full">Register</Button>
      </form>

      <p className="mt-5 text-center text-sm text-slate-500">
        Already registered?{" "}
        <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700">Log in</Link>
      </p>
    </div>
  );
}