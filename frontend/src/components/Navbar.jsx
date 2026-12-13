import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Button from "./Button";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link to="/" className="text-lg font-semibold text-blue-600">
          AirBooking
        </Link>
        {user ? (
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-600 sm:inline">
              {user.first_name || user.email}
              {user?.is_admin && " (Admin)"}
            </span>
            <Button variant="secondary" onClick={handleLogout}>
              Log out
            </Button>
          </div>
        ) : (
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/login" className="text-slate-600 hover:text-slate-900">Log in</Link>
            <Link to="/register" className="text-slate-600 hover:text-slate-900">Register</Link>
          </nav>
        )}
        {!user?.is_admin && (
  <>
    <Link to="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
      Flights
    </Link>
    <Link to="/my-trips" className="text-sm font-medium text-slate-600 hover:text-slate-900">
      My Trips
    </Link>
  </>
)}
      </div>
    </header>
  );
}