import GoogleTranslate from "./GoogleTranslate";
import { useState, useEffect } from "react";
import {
  getNgoStats,
  listDemands,
  listNgoMatches,
} from "../lib/api.js";
import { useNgoEvents } from "../lib/useNgoEvents.js";

export default function Dashboard({ ngo, onNavigate }) {
  const [stats, setStats] = useState(null);
  const [needs, setNeeds] = useState([]);
  const [error, setError] = useState(null);
  const [donations, setDonations] = useState([]);
  const loadData = async () => {
    try {
      const [statsData, needsData, donationData] = await Promise.all([
    getNgoStats(ngo.id),
    listDemands(ngo.id),
    listNgoMatches(ngo.id),
]);

setStats(statsData);
setNeeds(needsData);
setDonations(donationData);
setError(null);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [ngo.id]);

  useNgoEvents(ngo.id, loadData);

  return (
    <div className="dashboard">

      <div className="hero-section">
        <div className="hero-content">

          <span className="hero-badge">
            🤖 AI Powered NGO Portal
          </span>

          <h1 className="hero-title">
  Welcome Back,
  <br />
  {ngo.name}
</h1>

          <p className="hero-description">
            Manage your organization's needs, receive AI-powered donation
            matches and maximize your social impact.
          </p>
           <div className="language-container">
  <GoogleTranslate />
</div>
          <div className="hero-buttons">

            <button
              className="hero-btn hero-btn-primary"
              onClick={() => onNavigate("needs")}
            >
              ＋ Add New Need
            </button>

            <button
  className="hero-btn hero-btn-secondary"
  onClick={() => onNavigate("donations")}
>
  View Donations
</button>

          </div>

        </div>

        <div className="hero-image">

          <div className="hero-card">

            <div className="hero-icon">🎁</div>

            <h3>AI Smart Matching</h3>

<p>
  Currently tracking <strong>{stats?.pendingDonations ?? 0}</strong> incoming
  donations and <strong>{stats?.openNeeds ?? 0}</strong> active needs using
  AI-powered matching.
</p>

            <div className="hero-status">
              <span className="status-dot"></span>
              Live Matching Active
            </div>

          </div>

        </div>

      </div>

      {error && <div className="error-text">{error}</div>}

      <div className="stat-grid">

        <StatCard
          icon="📦"
          label="Open Needs"
          value={stats?.openNeeds}
          onClick={() => onNavigate("needs")}
        />

        <StatCard
          icon="⚡"
          label="Urgent Needs"
          value={stats?.urgentNeeds}
          onClick={() => onNavigate("needs")}
        />

        <StatCard
          icon="🎁"
          label="Incoming Donations"
          value={stats?.pendingDonations}
          onClick={() => onNavigate("donations")}
        />

        <StatCard
          icon="✅"
          label="Completed Needs"
          value={stats?.completedNeeds}
          onClick={() => onNavigate("completed")}
        />

      </div>
<div className="donation-panel">

  <div className="panel-header">
    <h2>🎁 Recent Donations</h2>
    <span>{donations.length} Incoming</span>
  </div>

  {donations.length === 0 ? (
    <p className="empty-state">
      No incoming donations.
    </p>
  ) : (
    donations.slice(0,5).map((donation) => (
      <div className="need-row" key={donation.id}>

        <div>
          <h4>{donation.item_label}</h4>
          <p>{donation.category}</p>
        </div>

        <strong>
          {donation.status}
        </strong>

      </div>
    ))
  )}

</div>
      <div className="insights-grid">

        <div className="needs-panel">

          <div className="panel-header">
            <h2>🔥 Top Priority Needs</h2>
            <span>{needs.length} Active</span>
          </div>

          {needs.length === 0 ? (
            <p className="empty-state">No active needs available.</p>
          ) : (
            needs.slice(0, 5).map((need) => (
              <div className="need-row" key={need.id}>

                <div>
                  <h4>{need.item_label}</h4>
                  <p>{need.category}</p>
                </div>

                <div className={`priority ${need.priority}`}>
                  {need.priority}
                </div>

              </div>
            ))
          )}

        </div>

        <div className="quick-card">

  <h3>📈 NGO Summary</h3>

  <div className="impact-row">
    <span>Open Needs</span>
    <strong>{stats?.openNeeds ?? 0}</strong>
  </div>

  <div className="impact-row">
    <span>Urgent Needs</span>
    <strong>{stats?.urgentNeeds ?? 0}</strong>
  </div>

  <div className="impact-row">
    <span>Incoming Donations</span>
    <strong>{stats?.pendingDonations ?? 0}</strong>
  </div>

  <div className="impact-row">
    <span>Completed Needs</span>
    <strong>{stats?.completedNeeds ?? 0}</strong>
  </div>

  <div className="accuracy-box">
    <span>Overall Progress</span>

    <h2>
      {stats
        ? Math.round(
            (stats.completedNeeds /
              Math.max(stats.completedNeeds + stats.openNeeds, 1)) *
              100
          )
        : 0}
      %
    </h2>

  </div>

</div>

      </div>

      <div className="dashboard-note">
        <h3>AI Insight</h3>

        <p>
          Every statistic above is interactive. Click any card to navigate
          directly to that section.
        </p>
      </div>

    </div>
  );
}

function StatCard({ icon, label, value, onClick }) {
  return (
    <button className="modern-card" onClick={onClick}>

      <div className="card-icon">
        {icon}
      </div>

      <h2>{value ?? 0}</h2>

      <h4>{label}</h4>

      <span className="card-link">
        View Details →
      </span>

    </button>
  );
}