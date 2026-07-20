import { useState } from "react";
import { getSubmissionTracking } from "../lib/api.js";

const PIPELINE = [
  { key: "matched", label: "Matched" },
  { key: "packaging_notified", label: "Packaging" },
  { key: "pickup_scheduled", label: "Pickup Scheduled" },
  { key: "collected", label: "Collected" },
  { key: "delivered", label: "Delivered" },
  { key: "acknowledged", label: "Acknowledged" }
];

export default function StatusTracker({ submissionId, currentStatus }) {
  const [expanded, setExpanded] = useState(false);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleToggle = async () => {
    if (!expanded && history === null) {
      setLoading(true);
      setError(null);
      try {
        const data = await getSubmissionTracking(submissionId);
        setHistory(data.history);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    setExpanded(!expanded);
  };

  if (currentStatus === "cancelled") {
    return <div className="tracker-cancelled">This donation was cancelled.</div>;
  }
  if (currentStatus === "waiting_list" || currentStatus === "draft" || currentStatus === "submitted") {
    return <div className="tracker-pending">Not yet matched to a pickup - nothing to track yet.</div>;
  }

  const currentIndex = PIPELINE.findIndex((s) => s.key === currentStatus);

  const timeFor = (stageKey) => {
    if (!history) return null;
    const entry = history.find((h) => h.status === stageKey);
    return entry ? new Date(entry.changed_at) : null;
  };

  return (
    <div className="tracker">
      <div className="tracker-steps">
        {PIPELINE.map((stage, i) => {
          const state = i < currentIndex ? "done" : i === currentIndex ? "current" : "upcoming";
          return (
            <div className={`tracker-step tracker-step--${state}`} key={stage.key}>
              <div className="tracker-step__dot">{state === "done" ? "✓" : i + 1}</div>
              <div className="tracker-step__label">{stage.label}</div>
              {i < PIPELINE.length - 1 && <div className={`tracker-step__line tracker-step__line--${state}`} />}
            </div>
          );
        })}
      </div>

      <button className="tracker-toggle" onClick={handleToggle}>
        {expanded ? "Hide timeline" : "View full timeline"}
      </button>

      {expanded && (
        <div className="tracker-history">
          {loading && <p className="muted">Loading timeline…</p>}
          {error && <div className="error-text">{error}</div>}
          {history && history.length === 0 && <p className="muted">No history recorded yet.</p>}
          {history &&
            history.map((h, i) => (
              <div className="tracker-history__row" key={i}>
                <span className="tracker-history__time">
                  {new Date(h.changed_at).toLocaleString()}
                </span>
                <span className="tracker-history__status">
                  {PIPELINE.find((s) => s.key === h.status)?.label || h.status}
                </span>
                {h.changed_by_ngo_name && (
                  <span className="tracker-history__by">by {h.changed_by_ngo_name}</span>
                )}
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
