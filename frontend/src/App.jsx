import { Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "./components/AdminLayout";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./context/AuthContext";
import Overview from "./pages/admin/Overview";
import Users from "./pages/admin/Users";
import BookingDetails from "./pages/BookingDetails";
import FlightDetails from "./pages/FlightDetails";
import Login from "./pages/Login";
import MyTrips from "./pages/MyTrips";
import Register from "./pages/Register";
import UserDashboard from "./pages/UserDashboard";
import Bookings from "./pages/admin/Bookings";
import FlightForm from "./pages/admin/FlightForm";
import Flights from "./pages/admin/Flights";

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.is_admin ? "/admin" : "/dashboard"} replace />;
}

export default function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
          <Route path="/flights/:id" element={<ProtectedRoute><FlightDetails /></ProtectedRoute>} />
          <Route path="/bookings/:id" element={<ProtectedRoute><BookingDetails /></ProtectedRoute>} />
          <Route path="/my-trips" element={<ProtectedRoute><MyTrips /></ProtectedRoute>} />

          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
            <Route index element={<Overview />} />
            <Route path="users" element={<Users />} />
          </Route>
          <Route path="/admin" element={<ProtectedRoute adminOnly><AdminLayout /></ProtectedRoute>}>
         <Route index element={<Overview />} />
         <Route path="users" element={<Users />} />
         <Route path="flights" element={<Flights />} />
         <Route path="flights/new" element={<FlightForm />} />
         <Route path="flights/:id/edit" element={<FlightForm />} />
         <Route path="bookings" element={<Bookings />} />
        </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}