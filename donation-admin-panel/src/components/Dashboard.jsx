import { useEffect, useState } from "react";
import { fetchAdminDonations, fetchAdminNgos, fetchAdminHealth, fetchAdminMetrics, setNgoVerified, deleteAdminNgo } from "../lib/api.js";
import { IconBox, IconHeart, IconPulse, IconLeaf, IconArrowUpRight, IconLogout } from "./icons.jsx";
import "./Dashboard.css";

const DONOR_APP_URL = import.meta.env.VITE_DONOR_APP_URL || "http://localhost:5173";
const NGO_PORTAL_URL = import.meta.env.VITE_NGO_PORTAL_URL || "http://localhost:5174";

const NAV_ITEMS = [
  { id: "donations", label: "Donations", Icon: IconBox, accent: "forest" },
  { id: "ngos", label: "NGOs", Icon: IconHeart, accent: "berry" },
  { id: "health", label: "System health", Icon: IconPulse, accent: "sky" },
  { id: "impact", label: "Impact", Icon: IconLeaf, accent: "amber" }
];

const STAT_ACCENTS = ["forest", "sky", "amber", "berry", "forest2", "sky"];

function formatDate(iso) {
  if (!iso) return "\u2014";
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function StatusBadge({ status }) {
  return <span className={`admin-badge admin-badge--${status}`}>{status.replace(/_/g, " ")}</span>;
}

function DonationsTable({ donations }) {
  if (donations.length === 0) {
    return <p className="admin-empty">No donations yet.</p>;
  }
  return (
    <div className="admin-table-wrap">
      <table className="admin-table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Donor</th>
            <th>Items</th>
            <th>Status</th>
            <th>NGO</th>
            <th>Pickup</th>
          </tr>
        </thead>
        <tbody>
          {donations.map((d) => (
            <tr key={d.id}>
              <td>{formatDate(d.created_at)}</td>
              <td>
                <div className="admin-table__primary">{d.donor_name}</div>
                <div className="admin-table__secondary">{d.donor_email}</div>
              </td>
              <td>{d.items.map((i) => `${i.quantity}x ${i.label}`).join(", ")}</td>
              <td>
                <StatusBadge status={d.status} />
              </td>
              <td>{d.ngoName || "\u2014"}</td>
              <td>{d.pickup_date ? `${formatDate(d.pickup_date)} \u00b7 ${d.pickup_time_slot}` : "\u2014"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NgosTable({ ngos, onSetVerified, onDelete, busyId }) {
  if (ngos.length === 0) {
    return <p className="admin-empty">No NGOs registered yet.</p>;
  }
  const sorted = [...ngos].sort((a, b) => Number(a.verified) - Number(b.verified));
  const pendingCount = ngos.filter((n) => !n.verified).length;

  const handleDeleteClick = (n) => {
    const activityNote =
      Number(n.demand_count) > 0 || Number(n.match_count) > 0
        ? ` This will also remove their ${n.demand_count} demand(s) and unlink ${n.match_count} match(es).`
        : "";
    const confirmed = window.confirm(
      `Delete "${n.name}" permanently? This can't be undone.${activityNote}`
    );
    if (confirmed) onDelete(n.id);
  };

  return (
    <>
      {pendingCount > 0 && (
        <p className="admin-pending-note">
          {pendingCount} NGO{pendingCount > 1 ? "s" : ""} waiting on approval - their demands won't appear in
          matching until approved.
        </p>
      )}
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>NGO</th>
              <th>Contact</th>
              <th>Status</th>
              <th>Demands listed</th>
              <th>Matches received</th>
              <th>Joined</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((n) => (
              <tr key={n.id}>
                <td className="admin-table__primary">{n.name}</td>
                <td>
                  <div className="admin-table__secondary">{n.email}</div>
                  <div className="admin-table__secondary">{n.phone || "\u2014"}</div>
                </td>
                <td>
                  <span className={`admin-badge ${n.verified ? "admin-badge--collected" : "admin-badge--waiting_list"}`}>
                    {n.verified ? "Approved" : "Pending"}
                  </span>
                </td>
                <td>{n.demand_count}</td>
                <td>{n.match_count}</td>
                <td>{formatDate(n.created_at)}</td>
                <td>
                  <div className="admin-table__actions">
                    <button
                      className={`admin-action-btn ${n.verified ? "admin-action-btn--revoke" : "admin-action-btn--approve"}`}
                      disabled={busyId === n.id}
                      onClick={() => onSetVerified(n.id, !n.verified)}
                    >
                      {busyId === n.id ? "\u2026" : n.verified ? "Revoke" : "Approve"}
                    </button>
                    <button
                      className="admin-action-btn admin-action-btn--delete"
                      disabled={busyId === n.id}
                      onClick={() => handleDeleteClick(n)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function SystemHealth({ health }) {
  if (!health) return <p className="admin-empty">Checking system health…</p>;

  const rows = [
    { label: "API", check: health.checks.api },
    { label: "Database", check: health.checks.database },
    { label: "Detection service", check: health.checks.detectionService }
  ];

  return (
    <div className="admin-health">
      <div className={`admin-health__overall admin-health__overall--${health.status}`}>
        <span className="admin-health__overall-dot" />
        Overall: {health.status === "ok" ? "All systems operational" : "Degraded"}
      </div>
      <div className="admin-health__grid">
        {rows.map((row) => (
          <div key={row.label} className="admin-health__card">
            <div className="admin-health__card-top">
              <span className="admin-health__card-label">{row.label}</span>
              <span className={`admin-health__dot admin-health__dot--${row.check.status}`} />
            </div>
            <div className="admin-health__card-status">{row.check.status}</div>
            {row.check.latencyMs != null && (
              <div className="admin-health__card-detail">{row.check.latencyMs}ms</div>
            )}
            {row.check.url && <div className="admin-health__card-detail">{row.check.url}</div>}
            {row.check.detail && <div className="admin-health__card-detail admin-health__card-detail--error">{row.check.detail}</div>}
          </div>
        ))}
      </div>
      <p className="admin-health__checked-at">Last checked: {new Date(health.checkedAt).toLocaleTimeString()}</p>
    </div>
  );
}

function ImpactMetrics({ metrics }) {
  if (!metrics) return <p className="admin-empty">Loading impact metrics…</p>;

  const statusMap = Object.fromEntries(metrics.submissionsByStatus.map((s) => [s.status, s.count]));
  const totalSubmissions = metrics.submissionsByStatus.reduce((sum, s) => sum + s.count, 0);
  const maxCategoryQty = Math.max(1, ...metrics.itemsByCategory.map((c) => c.quantity));

  const stats = [
    { value: metrics.totalDonors, label: "Donors" },
    { value: metrics.ngos.verified, label: "Approved NGOs" },
    { value: totalSubmissions, label: "Total donations" },
    { value: metrics.itemsCompletedTotal, label: "Items delivered" },
    { value: statusMap.waiting_list || 0, label: "On waiting list" },
    { value: metrics.notificationsSent, label: "Notifications sent" }
  ];

  return (
    <div className="admin-impact">
      <div className="admin-stat-grid">
        {stats.map((s, i) => (
          <div key={s.label} className={`admin-stat-card admin-stat-card--${STAT_ACCENTS[i % STAT_ACCENTS.length]}`}>
            <div className="admin-stat-card__value">{s.value}</div>
            <div className="admin-stat-card__label">{s.label}</div>
          </div>
        ))}
      </div>

      <h3 className="admin-impact__subhead">Items donated by category</h3>
      <div className="admin-bars">
        {metrics.itemsByCategory.length === 0 && <p className="admin-empty">No items recorded yet.</p>}
        {metrics.itemsByCategory.map((c, i) => (
          <div key={c.category} className="admin-bar-row">
            <span className="admin-bar-row__label">{c.category}</span>
            <div className="admin-bar-row__track">
              <div
                className={`admin-bar-row__fill admin-bar-row__fill--${STAT_ACCENTS[i % STAT_ACCENTS.length]}`}
                style={{ width: `${(c.quantity / maxCategoryQty) * 100}%` }}
              />
            </div>
            <span className="admin-bar-row__value">{c.quantity}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard({ token, username, onLogout }) {
  const [tab, setTab] = useState("donations");
  const [donations, setDonations] = useState(null);
  const [ngos, setNgos] = useState(null);
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);
  const [busyNgoId, setBusyNgoId] = useState(null);

  const loadAll = () => {
    Promise.all([fetchAdminDonations(token), fetchAdminNgos(token), fetchAdminMetrics(token)])
      .then(([donationsRes, ngosRes, metricsRes]) => {
        setDonations(donationsRes.submissions);
        setNgos(ngosRes.ngos);
        setMetrics(metricsRes);
      })
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    loadAll();
    fetchAdminHealth(token).then(setHealth).catch((err) => setError(err.message));
    // Health can drift (a dev server getting stopped/started), so recheck periodically.
    const interval = setInterval(() => {
      fetchAdminHealth(token).then(setHealth).catch(() => {});
    }, 15000);
    return () => clearInterval(interval);
  }, [token]);

  const handleSetVerified = async (ngoId, verified) => {
    setBusyNgoId(ngoId);
    try {
      await setNgoVerified(token, ngoId, verified);
      const ngosRes = await fetchAdminNgos(token);
      setNgos(ngosRes.ngos);
      const metricsRes = await fetchAdminMetrics(token);
      setMetrics(metricsRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyNgoId(null);
    }
  };

  const handleDeleteNgo = async (ngoId) => {
    setBusyNgoId(ngoId);
    try {
      await deleteAdminNgo(token, ngoId);
      const ngosRes = await fetchAdminNgos(token);
      setNgos(ngosRes.ngos);
      const metricsRes = await fetchAdminMetrics(token);
      setMetrics(metricsRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyNgoId(null);
    }
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === tab);
  const counts = { donations: donations?.length, ngos: ngos?.length };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar__brand">
          <span className="admin-sidebar__mark">
            <IconLeaf width={20} height={20} />
          </span>
          <div>
            <div className="admin-sidebar__brand-name">Regive</div>
            <div className="admin-sidebar__brand-tag">Admin console</div>
          </div>
        </div>

        <nav className="admin-sidebar__nav">
          {NAV_ITEMS.map(({ id, label, Icon, accent }) => (
            <button
              key={id}
              className={`admin-navitem admin-navitem--${accent} ${tab === id ? "admin-navitem--active" : ""}`}
              onClick={() => setTab(id)}
            >
              <Icon className="admin-navitem__icon" />
              <span>{label}</span>
              {counts[id] != null && <span className="admin-navitem__count">{counts[id]}</span>}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar__launchers">
          <div className="admin-sidebar__launchers-label">Open apps</div>
          <a className="admin-launcher-card" href={DONOR_APP_URL} target="_blank" rel="noreferrer">
            <div>
              <div className="admin-launcher-card__label">Donor app</div>
              <div className="admin-launcher-card__desc">Camera-capture flow</div>
            </div>
            <IconArrowUpRight width={15} height={15} />
          </a>
          <a className="admin-launcher-card" href={NGO_PORTAL_URL} target="_blank" rel="noreferrer">
            <div>
              <div className="admin-launcher-card__label">NGO portal</div>
              <div className="admin-launcher-card__desc">Demand + matching view</div>
            </div>
            <IconArrowUpRight width={15} height={15} />
          </a>
        </div>

        <div className="admin-sidebar__user">
          <div className="admin-sidebar__user-avatar">{username?.slice(0, 2).toUpperCase()}</div>
          <div className="admin-sidebar__user-name">{username}</div>
          <button className="admin-sidebar__logout" onClick={onLogout} title="Log out">
            <IconLogout width={16} height={16} />
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h1 className="admin-topbar__title">{activeNav?.label}</h1>
            <p className="admin-topbar__subtitle">AI-powered donor-NGO matching for maximum social impact</p>
          </div>
        </header>

        {error && <p className="admin-error">{error}</p>}

        <div className="admin-content">
          {tab === "donations" && (donations ? <DonationsTable donations={donations} /> : <p className="admin-empty">Loading…</p>)}
          {tab === "ngos" && (ngos ? <NgosTable ngos={ngos} onSetVerified={handleSetVerified} onDelete={handleDeleteNgo} busyId={busyNgoId} /> : <p className="admin-empty">Loading…</p>)}
          {tab === "health" && <SystemHealth health={health} />}
          {tab === "impact" && <ImpactMetrics metrics={metrics} />}
        </div>
      </main>
    </div>
  );
}
