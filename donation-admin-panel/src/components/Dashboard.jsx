import { useEffect, useState } from "react";
import { fetchAdminDonations, fetchAdminNgos, fetchAdminHealth, fetchAdminMetrics, setNgoVerified, deleteAdminNgo } from "../lib/api.js";
import { IconBox, IconHeart, IconPulse, IconLeaf, IconArrowUpRight, IconLogout } from "./icons.jsx";
import "./Dashboard.css";
import AnalyticsDashboard from "../pages/AnalyticsDashboard";
import AnalyticsOverview from "./AnalyticsOverview";
import GoogleTranslate from "./GoogleTranslate";
 import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer
} from "recharts";
import { useTranslation } from "react-i18next";



const DONOR_APP_URL = import.meta.env.VITE_DONOR_APP_URL || "http://localhost:5173";
const NGO_PORTAL_URL = import.meta.env.VITE_NGO_PORTAL_URL || "http://localhost:5174";

const NAV_ITEMS = [
  { id: "donations", label: "Donations", Icon: IconBox, accent: "forest" },
  { id: "ngos", label: "NGOs", Icon: IconHeart, accent: "berry" },
  { id: "health", label: "System health", Icon: IconPulse, accent: "sky" },
  { id: "impact", label: "Impact", Icon: IconLeaf, accent: "amber" },
  { id: "analytics", label: "Analytics", Icon: IconPulse, accent: "sky" }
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
  const [statusFilter, setStatusFilter] = useState("All");
const [page, setPage] = useState(1);

const PAGE_SIZE = 8;

const filtered = donations.filter(d => {

    if(statusFilter==="All") return true;

    return d.status===statusFilter;

});

const paginated = filtered.slice(

(page-1)*PAGE_SIZE,

page*PAGE_SIZE

);

const totalPages=Math.ceil(filtered.length/PAGE_SIZE);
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
          {paginated.map((d) => (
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

  const [showDeleteModal, setShowDeleteModal] = useState(false);
const [selectedNgo, setSelectedNgo] = useState(null);

const handleDeleteClick = (ngo) => {
  setSelectedNgo(ngo);
  setShowDeleteModal(true);
};

const confirmDelete = () => {
  if (!selectedNgo) return;

  onDelete(selectedNgo.id);

  setShowDeleteModal(false);
  setSelectedNgo(null);
};

  return (
  <>
    {pendingCount > 0 && (
      <p className="admin-pending-note">
        {pendingCount} NGO{pendingCount > 1 ? "s" : ""} waiting on approval -
        their demands won't appear in matching until approved.
      </p>
    )}

    <div className="table-toolbar">
     <input
  className="table-search"
  placeholder="Search NGO..."
  disabled
/>

      <select>
      
        <option value="All">All</option>
        <option value="matched">Matched</option>
        <option value="pickup_scheduled">Pickup Scheduled</option>
        <option value="delivered">Delivered</option>
        <option value="waiting_list">Waiting List</option>
      </select>

      <button className="export-btn">
        ⬇ Export CSV
      </button>
    </div>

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
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {sorted.map((n) => (
            <tr key={n.id}>
              <td className="admin-table__primary">{n.name}</td>

              <td>
                <div className="admin-table__secondary">{n.email}</div>
                <div className="admin-table__secondary">
                  {n.phone || "—"}
                </div>
              </td>

              <td>
                <span
                  className={`admin-badge ${
                    n.verified
                      ? "admin-badge--collected"
                      : "admin-badge--waiting_list"
                  }`}
                >
                  {n.verified ? "Approved" : "Pending"}
                </span>
              </td>

              <td>{n.demand_count}</td>
              <td>{n.match_count}</td>
              <td>{formatDate(n.created_at)}</td>

              <td>
                <div className="admin-table__actions">
                  <button
                    className={`admin-action-btn ${
                      n.verified
                        ? "admin-action-btn--revoke"
                        : "admin-action-btn--approve"
                    }`}
                    disabled={busyId === n.id}
                    onClick={() => onSetVerified(n.id, !n.verified)}
                  >
                    {busyId === n.id
                      ? "..."
                      : n.verified
                      ? "Revoke"
                      : "Approve"}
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
  if (!health) return <p className="admin-empty">Checking {t.systemHealth}</p>;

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
function Analytics({ metrics }) {

    if(!metrics) return null;

    const pieData = metrics.itemsByCategory.map(i=>({
        name:i.category,
        value:i.quantity
    }));

    const barData = metrics.submissionsByStatus.map(i=>({
        name:i.status,
        value:i.count
    }));

    return(

        <div>

            <h2>Donation Categories</h2>

            <ResponsiveContainer width="100%" height={350}>
                <PieChart>

                    <Pie
                        data={pieData}
                        dataKey="value"
                        outerRadius={120}
                        label
                    >
                        {pieData.map((e,index)=>

                            <Cell
                                key={index}
                                fill={[
                                    "#4CAF50",
                                    "#2196F3",
                                    "#FFC107",
                                    "#E91E63",
                                    "#9C27B0",
                                    "#FF5722"
                                ][index%6]}
                            />

                        )}
                    </Pie>

                    <Tooltip/>

                </PieChart>

            </ResponsiveContainer>

            <h2>Donation Status</h2>

            <ResponsiveContainer width="100%" height={350}>

                <BarChart data={barData}>

                    <CartesianGrid strokeDasharray="3 3"/>

                    <XAxis dataKey="name"/>

                    <YAxis/>

                    <Tooltip/>

                    <Bar
                        dataKey="value"
                        fill="#4CAF50"
                    />

                </BarChart>

            </ResponsiveContainer>

        </div>

    );

}
export default function Dashboard({ token, username, onLogout }) {
  const { t, i18n } = useTranslation();
  const [tab, setTab] = useState("donations");
  const [donations, setDonations] = useState(null);
  const [ngos, setNgos] = useState(null);
  const [health, setHealth] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState(null);
  const [busyNgoId, setBusyNgoId] = useState(null);
  const [search, setSearch] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(false);
const [announcement, setAnnouncement] = useState("");
  function downloadCSV() {

  const headers = [
    "Date",
    "Donor",
    "Items",
    "Status"
  ];

  const rows = filteredDonations.map(d => [
    formatDate(d.created_at),
    d.donor_name,
    d.items.map(i => i.label).join(", "),
    d.status
  ]);

  const csv = [
    headers,
    ...rows
  ]
    .map(e => e.join(","))
    .join("\n");

  const blob = new Blob([csv], {
    type: "text/csv"
  });

  const url = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "donations.csv";
  a.click();

  window.URL.revokeObjectURL(url);
}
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
  const translations = {
  en: {
    welcome: "Welcome back",
    subtitle: "Monitor donations, NGOs and platform health in real time.",
    search: "Search donations, NGOs...",
    donations: "Total Donations",
    ngos: "Approved NGOs",
    delivered: "Items Delivered",
    notifications: "Notifications"
  },

  te: {
    welcome: "స్వాగతం",
    subtitle: "దానాలు, ఎన్జీఓలు మరియు సిస్టమ్ ఆరోగ్యాన్ని పర్యవేక్షించండి.",
    search: "దానాలు లేదా ఎన్జీఓలను వెతకండి...",
    donations: "మొత్తం దానాలు",
    ngos: "ఆమోదించిన ఎన్జీఓలు",
    delivered: "పంపిణీ చేసిన వస్తువులు",
    notifications: "నోటిఫికేషన్లు"
  },

  hi: {
    welcome: "वापसी पर स्वागत है",
    subtitle: "दान, एनजीओ और सिस्टम की स्थिति देखें।",
    search: "दान या एनजीओ खोजें...",
    donations: "कुल दान",
    ngos: "स्वीकृत एनजीओ",
    delivered: "वितरित वस्तुएँ",
    notifications: "सूचनाएँ"
  }
};


  const filteredDonations =
  donations?.filter((d) => {
    const q = search.toLowerCase();

    return (
      d.donor_name?.toLowerCase().includes(q) ||
      d.donor_email?.toLowerCase().includes(q) ||
      d.ngoName?.toLowerCase().includes(q) ||
      d.status?.toLowerCase().includes(q) ||
      d.items?.some((i) => i.label.toLowerCase().includes(q))
    );
  }) || [];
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

  <div className="hero-left">

    <div className="hero-badge">
      🚀 AI Powered Donation Management
    </div>

    <h1 className="hero-title">
      {t("welcome")}, {username} 👋
    </h1>

    <p className="hero-subtitle">
      {t("subtitle")}
    </p>

    <div className="hero-search">

      <input
        className="admin-search"
        placeholder={t("search")}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

    </div>

  </div>

<div className="hero-right">

  {/* Notification */}
  <div className="top-actions">
     <div className="language-box">
  <GoogleTranslate />
</div>
    <div className="notification-wrapper">
        
      <button
        className="notification-btn"
        onClick={() => setShowNotifications(!showNotifications)}
      >
        🔔
        <span className="notification-count">3</span>
      </button>

      {showNotifications && (
        <div className="notification-dropdown">

          <h4>Notifications</h4>

          <div className="notification-item">
            📦 <span>New donation received</span>
          </div>

          <div className="notification-item">
            🏢 <span>NGO approved</span>
          </div>

          <div className="notification-item">
            🚚 <span>Pickup scheduled</span>
          </div>

          <div className="notification-item">
            ✔ <span>Donation delivered</span>
          </div>

        </div>
      )}

    </div>

    <div className="admin-date">
      {new Date().toLocaleDateString()}
    </div>

    <button
      className="logout-btn-top"
      onClick={onLogout}
    >
      Logout
    </button>

  </div>

</div>

</header>

        {error && <p className="admin-error">{error}</p>}

        
{metrics && (
  <AnalyticsOverview metrics={metrics} />
)}
<div className="admin-content">

   {tab === "donations" && metrics && (

    <div className="dashboard-cards">

  <div className="dashboard-card gradient-red">
    <div className="card-top">
      <div className="card-icon">📦</div>
      <div className="growth positive">+12%</div>
    </div>

    <h2>
      {metrics.submissionsByStatus.reduce((a,b)=>a+b.count,0)}
    </h2>

    <p>{t("donations")}</p>

    <div className="progress">
      <div className="progress-fill red-fill"></div>
    </div>
  </div>


  <div className="dashboard-card gradient-blue">
    <div className="card-top">
      <div className="card-icon">🏢</div>
      <div className="growth positive">+4</div>
    </div>

    <h2>{metrics.ngos.verified}</h2>

    <p>{t("ngos")}</p>

    <div className="progress">
      <div className="progress-fill blue-fill"></div>
    </div>
  </div>


  <div className="dashboard-card gradient-green">
    <div className="card-top">
      <div className="card-icon">🚚</div>
      <div className="growth positive">98%</div>
    </div>

    <h2>{metrics.itemsCompletedTotal}</h2>

    <p>{t("delivered")}</p>

    <div className="progress">
      <div className="progress-fill green-fill"></div>
    </div>
  </div>


  <div className="dashboard-card gradient-purple">
    <div className="card-top">
      <div className="card-icon">📩</div>
      <div className="growth">Live</div>
    </div>

    <h2>{metrics.notificationsSent}</h2>

    <p>{t("notifications")}</p>

    <div className="progress">
      <div className="progress-fill purple-fill"></div>
    </div>
  </div>

   <div className="dashboard-card gradient-orange">

  <div className="card-top">
    <div className="card-icon">👥</div>
    <div className="growth">Live</div>
  </div>

  <h2>{metrics.totalDonors}</h2>

  <p>Total Donors</p>

  <div className="progress">
    <div className="progress-fill orange-fill"></div>
  </div>

</div>
</div>
    

  )}

  {tab === "donations" && (

  <>

    <div className="dashboard-overview">

      <div className="quick-actions">

        <h3>⚡ Quick Actions</h3>

        <button
  className="quick-btn"
  onClick={() => setTab("ngos")}
>
  ✨ Add NGO
</button>

        <button
  className="quick-btn"
  onClick={() => setShowAnnouncement(true)}
>
  📩 Send Announcement
</button>

        <button
  className="quick-btn"
  onClick={downloadCSV}
>
  📊 Export Report
</button>

        <button
className="quick-btn"
onClick={()=>alert("Settings coming soon")}
>
⚙ Settings
</button>

      </div>

      <div className="recent-activity">

        <h3>📌 Recent Activity</h3>

        <div className="activity-item">
          <span>📦 New donation received</span>
          <small>2 min ago</small>
        </div>

        <div className="activity-item">
          <span>🏢 NGO approved</span>
          <small>15 min ago</small>
        </div>

        <div className="activity-item">
          <span>🚚 Pickup scheduled</span>
          <small>30 min ago</small>
        </div>

        <div className="activity-item">
          <span>✔ Donation delivered</span>
          <small>1 hour ago</small>
        </div>

      </div>

    </div>

    {donations ? (
      <DonationsTable donations={filteredDonations} />
    ) : (
      <p className="admin-empty">Loading...</p>
    )}

  </>

)}

  {tab === "ngos" && (
    ngos ? (
      <NgosTable
        ngos={ngos}
        onSetVerified={handleSetVerified}
        onDelete={handleDeleteNgo}
        busyId={busyNgoId}
      />
    ) : (
      <p className="admin-empty">Loading…</p>
    )
  )}

  {tab === "health" && <SystemHealth health={health} />}

  {tab === "impact" && <ImpactMetrics metrics={metrics} />}

  {tab === "analytics" && <AnalyticsDashboard token={token} />}

</div>
</main>
{showAnnouncement && (
  <div className="modal-overlay">
    <div className="modal-card">
      <h2>Send Announcement</h2>

      <textarea
        rows="6"
        value={announcement}
        onChange={(e)=>setAnnouncement(e.target.value)}
        placeholder="Write announcement..."
      />

      <div className="modal-actions">

        <button
          className="btn-secondary"
          onClick={()=>setShowAnnouncement(false)}
        >
          Cancel
        </button>

        <button
          className="btn-primary"
          onClick={()=>{
            alert("Announcement sent successfully");
            setAnnouncement("");
            setShowAnnouncement(false);
          }}
        >
          Send
        </button>

      </div>
    </div>
  </div>
)}
</div>
);
}