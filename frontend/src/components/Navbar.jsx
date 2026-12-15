import { NavLink, Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { signOut } from "../lib/authService";

export default function Navbar() {
  const { user, role } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    navigate("/", { replace: true });
    try {
      await signOut();
    } catch (err) {
      console.error("Logout failed:", err);
    }
  }

  return (
    <header className="navbar">
      <Link to="/" className="brand">Personalized Study AI</Link>
      <nav aria-label="Main navigation" className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        {user ? (
          <>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <span className="user-email">{user.email} ({role})</span>
            <button type="button" className="btn btn-small btn-outline" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <Link to="/register" className="btn btn-small">Get Started</Link>
          </>
        )}
      </nav>
    </header>
  );
}