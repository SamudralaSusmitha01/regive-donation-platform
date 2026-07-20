import { useState, useEffect } from "react";
import { getNgoStats } from "../lib/api.js";
import { useNgoEvents } from "../lib/useNgoEvents.js";

export default function Dashboard({ ngo, onNavigate }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  const loadStats = () => {
    getNgoStats(ngo.id).then(setStats).catch((err) => setError(err.message));
  };

  useEffect(loadStats, [ngo.id]);
  useNgoEvents(ngo.id, loadStats);

  return (
    <div>
      <div className="page-heading">
        <div className="page-eyebrow">Overview</div>
        <h2 className="page-title">Good to see you, {ngo.name}</h2>
        <p className="page-subtitle">Here's where your registry stands today.</p>
      </div>

      {error && <div className="error-text">{error}</div>}

      <div className="stat-grid">
        <StatCard
          num="01"
          label="Open needs"
          value={stats?.openNeeds}
          tone="teal"
          onClick={() => onNavigate("needs")}
        />
        <StatCard
          num="02"
          label="Marked urgent"
          value={stats?.urgentNeeds}
          tone="ember"
          onClick={() => onNavigate("needs")}
        />
        <StatCard
          num="03"
          label="Donations in progress"
          value={stats?.pendingDonations}
          tone="amber"
          onClick={() => onNavigate("donations")}
        />
        <StatCard
          num="04"
          label="Needs fulfilled"
          value={stats?.completedNeeds}
          tone="moss"
          onClick={() => onNavigate("completed")}
        />
      </div>

      <div className="dashboard-note">
        <p>
          <strong>Ledger, not a dashboard for its own sake.</strong> Every number above is an entry
          you can open — click a total to jump straight to that list.
        </p>
      </div>
    </div>
  );
}

function StatCard({ num, label, value, tone, onClick }) {
  return (
    <button className={`stat-card stat-card--${tone}`} onClick={onClick}>
      <span className="stat-card__num">{num}</span>
      <span className="stat-card__value">{value ?? "—"}</span>
      <span className="stat-card__label">{label}</span>
    </button>
  );
}
