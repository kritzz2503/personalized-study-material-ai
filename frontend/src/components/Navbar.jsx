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
      <Link to="/" className="brand">
        <span className="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          </svg>
        </span>
        Personalized Study AI
      </Link>
      <nav aria-label="Main navigation" className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        {user ? (
          <>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/profile">Profile</NavLink>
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