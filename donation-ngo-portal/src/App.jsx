import NotificationBell from "./components/NotificationBell";
import { useState, useEffect } from "react";
import Login from "./components/Login.jsx";
import Dashboard from "./components/Dashboard.jsx";
import NeedsRegistry from "./components/NeedsRegistry.jsx";
import CompletedNeeds from "./components/CompletedNeeds.jsx";
import IncomingDonations from "./components/IncomingDonations.jsx";
import ScanCheckin from "./components/ScanCheckin.jsx";
import { getStoredNgo, getToken, clearSession } from "./lib/auth.js";
import { getInitialTheme, setTheme } from "./lib/theme.js";
import "./portal.css";

const NAV_ITEMS = [
  {
    key: "dashboard",
    icon: "🏠",
    label: "Dashboard",
    desc: "Overview"
  },
  {
    key: "needs",
    icon: "📦",
    label: "Needs",
    desc: "Manage Requests"
  },
  {
    key: "donations",
    icon: "🎁",
    label: "Donations",
    desc: "Incoming"
  },
  {
    key: "completed",
    icon: "✅",
    label: "Completed",
    desc: "History"
  }
];

export default function App() {
  const [ngo, setNgo] = useState(null);
  const [checkedSession, setCheckedSession] = useState(false);
  const [tab, setTab] = useState("dashboard");
  const [theme, setThemeState] = useState(getInitialTheme);
  const [collapsed, setCollapsed] = useState(false);
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setThemeState(next);
  };

  // Lightweight path check - no router library needed for one extra page.
  // A QR code encodes a URL like /scan/<submissionId>/<stage>?token=...;
  // opening it (e.g. a volunteer's own phone, not logged into anything)
  // lands here - checked *before* the login gate below, since scanning
  // must work with zero login.
  const scanMatch = window.location.pathname.match(/^\/scan\/([^/]+)\/([^/]+)$/);
  const scanSubmissionId = scanMatch ? scanMatch[1] : null;
  const scanStage = scanMatch ? scanMatch[2] : null;
  const scanToken = new URLSearchParams(window.location.search).get("token");

  useEffect(() => {
    const stored = getStoredNgo();
    if (stored && getToken()) setNgo(stored);
    setCheckedSession(true);
  }, []);

  if (scanSubmissionId) {
    // Deliberately renders before the session check / login gate below -
    // this page must work for anyone with a phone camera, no NGO account.
    return <ScanCheckin submissionId={scanSubmissionId} stage={scanStage} token={scanToken} />;
  }

  if (!checkedSession) return null;

  if (!ngo) {
    return <Login onAuthenticated={setNgo} />;
  }

  const handleLogout = () => {
    clearSession();
    setNgo(null);
    setTab("dashboard");
  };

  return (
    <div className="shell">
      <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
        <div className="sidebar__brand">

  <button
    className="sidebar-toggle"
    onClick={() => setCollapsed(!collapsed)}
  >
    ☰
  </button>

  <span className="brand-mark" aria-hidden="true">
    <svg width="16" height="16" viewBox="0 0 34 34" fill="none">
      <path
        d="M17 3 C 9 3 4 9 4 17 C 4 25 9 31 17 31"
        stroke="#fff"
        strokeWidth="2.5"
      />
      <path
        d="M12 17 L16 21 L24 11"
        stroke="#fff"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  </span>

  {!collapsed && <span>ReGive NGO</span>}

</div>

        <nav className="sidebar__nav">
  {NAV_ITEMS.map((item) => (
    <button
      key={item.key}
      className={`sidebar-link ${tab === item.key ? "active" : ""}`}
      onClick={() => setTab(item.key)}
    >
      <span className="sidebar-link-icon">
        {item.icon}
      </span>

      {!collapsed && (
      <div className="sidebar-link-text">
        <span>{item.label}</span>
        <small>{item.desc}</small>
      </div>
      )}
    </button>
  ))}
</nav>

        <button
    className="theme-toggle"
    onClick={toggleTheme}
>
    {collapsed
        ? (theme === "dark" ? "☀️" : "🌙")
        : (theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode")}
</button>

        {!collapsed && (
<div className="sidebar__org">
          <div className="sidebar__org-name">{ngo.name}</div>
          <div className="sidebar__org-email">{ngo.email}</div>
          <button className="sidebar__logout" onClick={handleLogout}>Sign out</button>
        </div>
        )}
      </aside>

     <main className="content">

  <div className="topbar">

    <NotificationBell ngoId={ngo.id} />

  </div>

  {tab === "dashboard" && (
    <Dashboard ngo={ngo} onNavigate={setTab} />
  )}

  {tab === "needs" && (
    <NeedsRegistry ngo={ngo} />
  )}

  {tab === "completed" && (
    <CompletedNeeds ngo={ngo} />
  )}

  {tab === "donations" && (
    <IncomingDonations ngo={ngo} />
  )}

</main>
    </div>
  );
}
