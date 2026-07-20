import { useState, useEffect } from "react";
import { listCompletedDemands, reopenDemand } from "../lib/api.js";

export default function CompletedNeeds({ ngo }) {
  const [demands, setDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setLoading(true);
    listCompletedDemands(ngo.id)
      .then(setDemands)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [ngo.id]);

  const handleReopen = async (id) => {
    setBusyId(id);
    try {
      await reopenDemand(id);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-heading">
        <div className="page-eyebrow">Registry</div>
        <h2 className="page-title">Completed needs</h2>
        <p className="page-subtitle">Needs that have been fully matched and fulfilled — kept for your records.</p>
      </div>

      {error && <div className="error-text">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && demands.length === 0 && (
        <div className="empty-state">
          Nothing here yet. Mark a need as fulfilled from the Needs page once it's been fully met.
        </div>
      )}

      {!loading && demands.length > 0 && (
        <div className="ledger">
          {demands.map((d, i) => (
            <div className="ledger-entry ledger-entry--done" key={d.id}>
              <span className="ledger-entry__num">{String(i + 1).padStart(2, "0")}</span>
              <div className="ledger-entry__body">
                <div className="ledger-entry__title">{d.item_label}</div>
                <div className="ledger-entry__meta">
                  {d.category} · {d.quantity_needed} needed · fulfilled{" "}
                  {d.fulfilled_at ? new Date(d.fulfilled_at).toLocaleDateString() : ""}
                </div>
              </div>
              <span className="done-badge">Fulfilled</span>
              <button
                className="ledger-entry__action"
                onClick={() => handleReopen(d.id)}
                disabled={busyId === d.id}
                title="Move this back to open needs"
              >
                Reopen
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
