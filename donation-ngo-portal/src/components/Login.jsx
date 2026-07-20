import { useState } from "react";
import { loginNgo, registerNgo } from "../lib/api.js";
import { saveSession } from "../lib/auth.js";

export default function Login({ onAuthenticated }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [form, setForm] = useState({
    name: "", email: "", phone: "", address: "", password: "",
    latitude: "", longitude: ""
  });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Your browser doesn't support location access - enter coordinates manually if you have them.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6)
        }));
        setLocating(false);
      },
      () => {
        setError("Couldn't get your location - check browser permissions, or enter coordinates manually.");
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (mode === "login" && (!form.email.trim() || !form.password)) {
      setError("Enter your email and password.");
      return;
    }
    if (mode === "register" && (!form.name.trim() || !form.email.trim() || !form.password)) {
      setError("Organization name, email, and password are required.");
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === "login"
          ? await loginNgo(form.email.trim(), form.password)
          : await registerNgo({
              name: form.name.trim(),
              email: form.email.trim(),
              phone: form.phone.trim() || undefined,
              address: form.address.trim() || undefined,
              latitude: form.latitude !== "" ? Number(form.latitude) : undefined,
              longitude: form.longitude !== "" ? Number(form.longitude) : undefined,
              password: form.password
            });
      saveSession(result.ngo, result.token);
      onAuthenticated(result.ngo);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-panel">
        <div className="auth-mark auth-mark--badge" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 34 34" fill="none">
            <path d="M17 3 C 9 3 4 9 4 17 C 4 25 9 31 17 31" stroke="#fff" strokeWidth="2.5" fill="none" />
            <path d="M12 17 L 16 21 L 24 11" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <div className="auth-eyebrow">Regive — NGO Ledger</div>
        <h1 className="auth-title">
          {mode === "login" ? "Sign back in" : "Open your organization's ledger"}
        </h1>
        <p className="auth-subtitle">
          {mode === "login"
            ? "Track your needs, review matched donations, and keep your registry current."
            : "One entry gets your organization listed and ready to receive matched donations."}
        </p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" && (
            <label className="auth-field">
              <span>Organization name</span>
              <input value={form.name} onChange={update("name")} placeholder="e.g. Hopewell Community Kitchen" autoComplete="organization" />
            </label>
          )}

          <label className="auth-field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={update("email")} placeholder="you@organization.org" autoComplete="email" />
          </label>

          {mode === "register" && (
            <>
              <label className="auth-field">
                <span>Phone <em>(optional)</em></span>
                <input value={form.phone} onChange={update("phone")} placeholder="+1 555 010 2200" autoComplete="tel" />
              </label>
              <label className="auth-field">
                <span>Address <em>(optional)</em></span>
                <input value={form.address} onChange={update("address")} placeholder="Street, city" autoComplete="street-address" />
              </label>
              <div className="auth-field">
                <span>Location <em>(so donors can see distance to you)</em></span>
                <button type="button" className="auth-location-btn" onClick={handleUseCurrentLocation} disabled={locating}>
                  {locating ? "Getting location…" : form.latitude ? "✓ Location captured - click to redo" : "📍 Use my current location"}
                </button>
              </div>
            </>
          )}

          <label className="auth-field">
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={update("password")}
              placeholder={mode === "register" ? "At least 8 characters" : "••••••••"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          </label>

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>

        <div className="auth-switch">
          {mode === "login" ? (
            <>New to Regive? <button onClick={() => { setMode("register"); setError(null); }}>Register your organization</button></>
          ) : (
            <>Already registered? <button onClick={() => { setMode("login"); setError(null); }}>Sign in instead</button></>
          )}
        </div>
      </div>

      <div className="auth-side" aria-hidden="true">
        <div className="auth-side__ledger">
          <div className="auth-side__line">
            <span className="auth-side__num">01</span>
            <span>Winter jackets — <em>needed</em></span>
          </div>
          <div className="auth-side__line">
            <span className="auth-side__num">02</span>
            <span>Rice, 25kg sacks — <em>matched</em></span>
          </div>
          <div className="auth-side__line auth-side__line--done">
            <span className="auth-side__num">03</span>
            <span>Children's books — <em>fulfilled</em></span>
          </div>
        </div>
        <p className="auth-side__caption">Every need, logged and matched in real time.</p>
      </div>
    </div>
  );
}
