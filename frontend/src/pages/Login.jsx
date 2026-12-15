import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signIn, signUp } from "../lib/authService";
import { pickNewQuote } from "../lib/quotes";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login({ mode = "login" }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();

  const [values, setValues] = useState({
    email: "", password: "", confirm: "", role: "student",
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    setValues({ ...values, [e.target.name]: e.target.value });
  }

  function validate() {
    const next = {};
    if (!values.email.trim()) next.email = "Email is required.";
    else if (!EMAIL_PATTERN.test(values.email.trim())) next.email = "Enter a valid email address.";

    if (!values.password) next.password = "Password is required.";
    else if (isRegister && values.password.length < 8)
      next.password = "Password must be at least 8 characters.";

    if (isRegister && values.confirm !== values.password)
      next.confirm = "Passwords do not match.";

    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    setMessage("");

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      const email = values.email.trim();
      if (isRegister) {
        const result = await signUp({ email, password: values.password, role: values.role });
        if (result.needsConfirmation) {
          setMessage("Account created. Check your email to confirm, then log in.");
          return;
        }
      } else {
        await signIn({ email, password: values.password });
      }
      pickNewQuote();
      navigate("/dashboard");
    } catch (err) {
      setServerError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="auth-card">
      <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
      <p className="auth-sub">
        {isRegister ? "Start your personalized study journey." : "Log in to continue learning."}
      </p>

      {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
      {message && <div className="alert alert-success" role="status">{message}</div>}

      <form onSubmit={handleSubmit} noValidate autoComplete="off">
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email" name="email" type="email" autoComplete="off"
            value={values.email} onChange={handleChange}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          {errors.email && <span id="email-error" className="field-error">{errors.email}</span>}
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password" name="password" type="password"
            autoComplete={isRegister ? "new-password" : "off"}
            value={values.password} onChange={handleChange}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
          />
          {errors.password && <span id="password-error" className="field-error">{errors.password}</span>}
        </div>

        {isRegister && (
          <>
            <div className="field">
              <label htmlFor="confirm">Confirm password</label>
              <input
                id="confirm" name="confirm" type="password" autoComplete="new-password"
                value={values.confirm} onChange={handleChange}
                aria-invalid={Boolean(errors.confirm)}
                aria-describedby={errors.confirm ? "confirm-error" : undefined}
              />
              {errors.confirm && <span id="confirm-error" className="field-error">{errors.confirm}</span>}
            </div>

            <div className="field">
              <label htmlFor="role">I am a</label>
              <select id="role" name="role" value={values.role} onChange={handleChange}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </div>
          </>
        )}

        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Please wait..." : isRegister ? "Create account" : "Log in"}
        </button>
      </form>

      <p className="auth-switch">
        {isRegister ? (
          <>Already have an account? <Link to="/login">Log in</Link></>
        ) : (
          <>New here? <Link to="/register">Create an account</Link></>
        )}
      </p>
    </section>
  );
}