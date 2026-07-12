import { useState, useEffect } from "react";
import { listNgoMatches, updateSubmissionStatus } from "../lib/api.js";

const STATUS_LABELS = {
  pickup_scheduled: "Pickup scheduled",
  collected: "Collected",
  delivered: "Delivered",
  acknowledged: "Acknowledged",
  cancelled: "Cancelled"
};

const NEXT_STATUSES = ["pickup_scheduled", "collected", "delivered", "acknowledged", "cancelled"];

export default function IncomingDonations({ ngo }) {
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = () => {
    setLoading(true);
    listNgoMatches(ngo.id)
      .then(setMatches)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [ngo.id]);

  const handleStatusChange = async (submissionId, status) => {
    try {
      await updateSubmissionStatus(submissionId, status);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h3 style={{ marginBottom: 4 }}>Incoming donations</h3>
      <p style={{ color: "#666", fontSize: 13, marginBottom: 16 }}>
        Donations matched and scheduled with your organization.
      </p>

      {error && <div className="error-text">{error}</div>}
      {loading && <p style={{ color: "#888" }}>Loading…</p>}

      {!loading && matches.length === 0 && (
        <div className="empty-state">No donations matched yet. They'll show up here once a donor is matched to you.</div>
      )}

      {!loading &&
        matches.map((m) => (
          <div className="donation-card" key={m.match_id}>
            <div className="donation-card__top">
              <div>
                <div className="donation-card__donor">{m.donor_name}</div>
                <div className="donation-card__meta">
                  {m.donor_phone} · {m.donor_email}
                  {m.donor_address ? ` · ${m.donor_address}` : ""}
                </div>
                <div className="donation-card__meta">
                  Pickup: {new Date(m.pickup_date).toLocaleDateString()} · {m.pickup_time_slot}
                </div>
              </div>
              <span className={`status-badge status-${m.submission_status}`}>
                {STATUS_LABELS[m.submission_status] || m.submission_status}
              </span>
            </div>

            <div className="donation-card__items">
              {m.items.map((item, i) => (
                <div key={i}>
                  {item.quantity}× {item.label} <span style={{ color: "#999" }}>({item.category})</span>
                </div>
              ))}
            </div>

            <div className="donation-card__actions">
              <select
                className="status-select"
                value={m.submission_status}
                onChange={(e) => handleStatusChange(m.submission_id, e.target.value)}
              >
                {NEXT_STATUSES.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
            </div>
          </div>
        ))}
    </div>
  );
}
