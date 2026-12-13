import { NavLink, Link } from "react-router-dom";

export default function Navbar() {
  return (
    <header className="navbar">
      <Link to="/" className="brand">Personalized Study AI</Link>
      <nav aria-label="Main navigation" className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/login">Login</NavLink>
        <Link to="/register" className="btn btn-small">Get Started</Link>
      </nav>
    </header>
  );
}
