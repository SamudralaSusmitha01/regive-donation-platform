import { useState } from "react";
import { adminLogin } from "../lib/api.js";
import { IconLeaf } from "./icons.jsx";
import "./Login.css";

export default function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { token, username: loggedInAs } = await adminLogin(username, password);
      onLogin({ token, username: loggedInAs });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login">
      <div className="admin-login__card">
        <div className="admin-login__mark">
          <IconLeaf width={22} height={22} />
        </div>
        <h1 className="admin-login__title">Regive Admin</h1>
        <p className="admin-login__subtitle">Sign in to manage the platform.</p>

        <form onSubmit={handleSubmit}>
          <label className="admin-login__label">Username</label>
          <input
            className="admin-login__field"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoFocus
          />

          <label className="admin-login__label">Password</label>
          <input
            className="admin-login__field"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {error && <div className="admin-login__error">{error}</div>}

          <button className="admin-login__submit" type="submit" disabled={loading}>
            {loading ? "Signing in\u2026" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
