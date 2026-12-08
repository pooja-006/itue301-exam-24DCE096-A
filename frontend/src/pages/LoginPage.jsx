import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import FeedbackMessage from "../components/FeedbackMessage.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import apiErrorMessage from "../utils/apiError.js";

function LoginPage() {
  const { token, role, login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "patient",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (token) {
    return <Navigate to={role === "doctor" ? "/doctor" : "/my-appointments"} replace />;
  }

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = isRegistering
        ? await register(form)
        : await login(form.email, form.password);
      navigate(user.role === "doctor" ? "/doctor" : "/my-appointments", { replace: true });
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  function toggleMode() {
    setIsRegistering((current) => !current);
    setError("");
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/">
          <span className="brand-mark">M</span>
          <span>MediSlot</span>
        </Link>
        <p className="eyebrow">{isRegistering ? "Create your account" : "Welcome back"}</p>
        <h1>{isRegistering ? "Join MediSlot" : "Sign in"}</h1>
        <p className="muted">
          {isRegistering
            ? "Patients can register directly. Doctors need an available seeded doctor email."
            : "Sign in to manage clinic appointments."}
        </p>
        <form className="form-stack" onSubmit={handleSubmit}>
          {isRegistering && (
            <>
              <label>
                Full name
                <input
                  autoComplete="name"
                  maxLength="80"
                  minLength="2"
                  name="name"
                  onChange={updateField}
                  required
                  value={form.name}
                />
              </label>
              <label>
                Account type
                <select name="role" onChange={updateField} value={form.role}>
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor (seeded profile only)</option>
                </select>
              </label>
            </>
          )}
          <label>
            Email address
            <input
              autoComplete="email"
              name="email"
              onChange={updateField}
              required
              type="email"
              value={form.email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete={isRegistering ? "new-password" : "current-password"}
              minLength="8"
              name="password"
              onChange={updateField}
              required
              type="password"
              value={form.password}
            />
          </label>
          <FeedbackMessage>{error}</FeedbackMessage>
          <button className="button button-primary button-full" disabled={loading} type="submit">
            {loading
              ? "Please wait..."
              : isRegistering
                ? "Create account"
                : "Sign in"}
          </button>
        </form>
        <p className="form-switch">
          {isRegistering ? "Already registered?" : "New to MediSlot?"}{" "}
          <button className="text-button" onClick={toggleMode} type="button">
            {isRegistering ? "Sign in" : "Create an account"}
          </button>
        </p>
      </section>
    </main>
  );
}

export default LoginPage;
