import { useState, useEffect } from "react";
import { listNgoMatches, updateSubmissionStatus, qrCodeImageUrl } from "../lib/api.js";
import { useNgoEvents } from "../lib/useNgoEvents.js";
import StatusTracker from "./StatusTracker.jsx";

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
  const [qrOpenFor, setQrOpenFor] = useState(null);
  const [toast, setToast] = useState(null);

  const load = () => {
    setLoading(true);
    listNgoMatches(ngo.id)
      .then(setMatches)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [ngo.id]);

  useNgoEvents(ngo.id, (data) => {
    setToast(
      data.donorName
        ? `New donation from ${data.donorName} (${data.itemCount || 1} item${data.itemCount === 1 ? "" : "s"})`
        : "A new donation just came in"
    );
    load();
    setTimeout(() => setToast(null), 6000);
  });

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
      {toast && <div className="live-toast">🔔 {toast}</div>}

      <div className="page-heading">
        <div className="page-eyebrow">Workflow</div>
        <h2 className="page-title">Incoming donations</h2>
        <p className="page-subtitle">Donations matched and scheduled with your organization. Updates live - no refresh needed.</p>
      </div>

      {error && <div className="error-text">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && matches.length === 0 && (
        <div className="empty-state">
          No donations matched yet. They'll show up here once a donor is matched to you.
        </div>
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
                  {item.quantity}× {item.label} <span className="muted">({item.category})</span>
                </div>
              ))}
            </div>

            <StatusTracker submissionId={m.submission_id} currentStatus={m.submission_status} />

            <div className="donation-card__actions">
              <button
                className="btn-secondary"
                onClick={() => setQrOpenFor(qrOpenFor === m.submission_id ? null : m.submission_id)}
              >
                {qrOpenFor === m.submission_id ? "Hide scan code" : "Show scan code"}
              </button>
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

            {qrOpenFor === m.submission_id && (
              <div className="donation-qr">
                <div className="donation-qr__item">
                  <img
                    src={qrCodeImageUrl(m.submission_id, "collected")}
                    alt="QR code to mark as collected"
                    width={140}
                    height={140}
                  />
                  <p className="donation-qr__label">Scan at pickup → marks "Collected"</p>
                </div>
                <div className="donation-qr__item">
                  <img
                    src={qrCodeImageUrl(m.submission_id, "delivered")}
                    alt="QR code to mark as delivered"
                    width={140}
                    height={140}
                  />
                  <p className="donation-qr__label">Scan at delivery → marks "Delivered"</p>
                </div>
                <p className="muted donation-qr__hint">
                  Print or display these - scanning either one auto-updates status immediately,
                  no login or button-tapping needed on the scanning device.
                </p>
              </div>
            )}
          </div>
        ))}
    </div>
  );
}
