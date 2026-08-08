import { useEffect, useState } from "react";
import {
  PackageCheck,
  Clock,
  CalendarClock,
  ArrowLeft
} from "lucide-react";
import { fetchDonorSubmissions } from "../lib/api.js";
import CategoryTag from "./CategoryTag.jsx";
import {
  Bell,
  UserCircle2,
  ChevronDown
} from "lucide-react";
import "./DonorDashboard.css";
import NotificationPanel from "./NotificationPanel.jsx";
import GoogleTranslate from "./GoogleTranslate";
import "./GoogleTranslate.css";
const DONATED_STATUSES = ["collected", "delivered", "acknowledged"];
const SCHEDULED_STATUSES = ["pickup_scheduled"];
const PENDING_STATUSES = ["draft", "submitted", "matched", "packaging_notified", "waiting_list"];

function groupByStatus(submissions) {
  const groups = { donated: [], scheduled: [], pending: [] };
  for (const sub of submissions) {
    if (DONATED_STATUSES.includes(sub.status)) groups.donated.push(sub);
    else if (SCHEDULED_STATUSES.includes(sub.status)) groups.scheduled.push(sub);
    else if (PENDING_STATUSES.includes(sub.status)) groups.pending.push(sub);
  }
  return groups;
}

function itemSummary(items) {
  return items.map((i) => `${i.quantity}x ${i.label}`).join(", ");
}

function formatDate(iso) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function SubmissionRow({ sub, onTrack }) {
  return (
    <div className="donor-dash__row">
      <div className="donor-dash__row-top">
        <span className="donor-dash__row-date">{formatDate(sub.created_at)}</span>
        {sub.ngoName && <span className="donor-dash__row-ngo">{sub.ngoName}</span>}
      </div>
      <div className="donor-dash__row-items">{itemSummary(sub.items)}</div>
      <div className="donor-dash__row-tags">
        {[...new Set(sub.items.map((i) => i.category))].map((c) => (
          <CategoryTag key={c} category={c} size="sm" />
        ))}
      </div>
      {sub.pickup_date && (
        <div className="donor-dash__row-pickup">
          Pickup {formatDate(sub.pickup_date)} · {sub.pickup_time_slot}
        </div>
      )}
      <button
  className="track-btn"
  onClick={() => onTrack(sub)}
>
  Track Donation
</button>
    </div>
  );
}

function Section({ title, icon: Icon, subs, emptyText, onTrack }) {
  return (
    <div className="donor-dash__section">
      <div className="donor-dash__section-title">
        <Icon size={16} strokeWidth={2.25} />
        {title}
        <span className="donor-dash__count">{subs.length}</span>
      </div>
      {subs.length === 0 ? (
        <p className="donor-dash__empty">{emptyText}</p>
      ) : (
        subs.map((sub) => <SubmissionRow key={sub.id} sub={sub} onTrack={onTrack} />)
      )}
    </div>
  );
}

/**
 * DonorDashboard
 *
 * Lets a returning donor see everything they've given, split into:
 * donated (collected/delivered), scheduled (pickup booked), and
 * pending (waiting on a match). Looked up by email since there's no
 * login system - the email is remembered locally after any submission.
 */
export default function DonorDashboard({
  onBack,
  onTrack,
  onProfile,
  onSettings
}) {
  const [email, setEmail] = useState(() => localStorage.getItem("regive_donor_email") || "");
  const [inputEmail, setInputEmail] = useState(email);
  const [submissions, setSubmissions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    if (!email) return;
    setLoading(true);
    setError(null);
    fetchDonorSubmissions(email)
      .then(setSubmissions)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [email]);

  const handleLookup = () => {
    if (!inputEmail.trim()) return;
    localStorage.setItem("regive_donor_email", inputEmail.trim());
    setEmail(inputEmail.trim());
  };

return (
  <div className="donor-dash">

    <div className="donor-topbar">
      <GoogleTranslate />

      <button
        className="donor-dash__back"
        onClick={onBack}
      >
        <ArrowLeft size={16} strokeWidth={2.25} />
        Back
      </button>
    </div>

    <h2 className="donor-dash__title">My Donations</h2>

    <div className="donor-dashboard-header">

  <div>
    <h1>Welcome Back 👋</h1>
    <p>Manage your donations from one place.</p>
  </div>

  <div className="dashboard-actions">

  <button
    className="profile-btn"
    onClick={onProfile}
  >
    👤 My Profile
  </button>

  <button
    className="settings-btn"
    onClick={onSettings}
  >
    ⚙ Settings
  </button>

</div>

</div>

    {!email && (
      <div className="donor-dash__lookup">

        <p className="donor-dash__lookup-text">
          Enter the email you donated with to see your history.
        </p>

        <input
          className="donor-dash__lookup-field"
          type="email"
          placeholder="you@example.com"
          value={inputEmail}
          onChange={(e) => setInputEmail(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLookup()}
        />

        <button
          className="donor-dash__lookup-btn"
          onClick={handleLookup}
        >
          View My Donations
        </button>

      </div>
    )}

    {email && loading && (
      <p className="donor-dash__empty">
        Loading...
      </p>
    )}

    {email && error && (
      <p className="donor-dash__error">
        {error}
      </p>
    )}

    {email && submissions && (
      <>
        <p className="donor-dash__subtitle">
          Showing donations for {email}
        </p>

        <NotificationPanel submissions={submissions} />

        {(() => {
          const groups = groupByStatus(submissions);

          return (
            <>
              <Section
                title="Donated"
                icon={PackageCheck}
                subs={groups.donated}
                emptyText="Nothing collected yet."
                onTrack={onTrack}
              />

              <Section
                title="Scheduled"
                icon={CalendarClock}
                subs={groups.scheduled}
                emptyText="No pickups booked right now."
                onTrack={onTrack}
              />

              <Section
                title="Pending"
                icon={Clock}
                subs={groups.pending}
                emptyText="Nothing waiting on a match."
                onTrack={onTrack}
              />
            </>
          );
        })()}
      </>
    )}

  </div>
);
}