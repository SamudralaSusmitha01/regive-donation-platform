import { useState } from "react";
import Login from "./components/Login.jsx";
import Dashboard from "./components/Dashboard.jsx";

export default function App() {
  const [session, setSession] = useState(() => {
    const token = localStorage.getItem("regive_admin_token");
    const username = localStorage.getItem("regive_admin_username");
    return token && username ? { token, username } : null;
  });

  const handleLogin = ({ token, username }) => {
    localStorage.setItem("regive_admin_token", token);
    localStorage.setItem("regive_admin_username", username);
    setSession({ token, username });
  };

  const handleLogout = () => {
    localStorage.removeItem("regive_admin_token");
    localStorage.removeItem("regive_admin_username");
    setSession(null);
  };

  if (!session) {
    return <Login onLogin={handleLogin} />;
  }

  return <Dashboard token={session.token} username={session.username} onLogout={handleLogout} />;
}
