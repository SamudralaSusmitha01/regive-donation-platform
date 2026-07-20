import { useState, useEffect } from "react";
import { listDemands, createDemand, updateDemand, deleteDemand, fulfillDemand } from "../lib/api.js";

const CATEGORIES = ["clothing", "food", "books", "electronics", "furniture", "utensils", "other"];
const PRIORITIES = ["low", "medium", "high", "urgent"];

export default function NeedsRegistry({ ngo }) {
  const [demands, setDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ category: "clothing", item_label: "", quantity_needed: "", priority: "medium", expiry_date: "" });
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setLoading(true);
    listDemands(ngo.id)
      .then(setDemands)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [ngo.id]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.item_label.trim() || !form.quantity_needed) return;
    setSaving(true);
    setError(null);
    try {
      await createDemand({
        ngo_id: ngo.id,
        category: form.category,
        item_label: form.item_label.trim(),
        quantity_needed: Number(form.quantity_needed),
        priority: form.priority,
        expiry_date: form.expiry_date || null
      });
      setForm({ category: "clothing", item_label: "", quantity_needed: "", priority: "medium", expiry_date: "" });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePriorityChange = async (id, priority) => {
    try {
      await updateDemand(id, { priority });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFulfill = async (id) => {
    setBusyId(id);
    try {
      await fulfillDemand(id);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      await deleteDemand(id);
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
        <h2 className="page-title">Needs</h2>
        <p className="page-subtitle">What your organization is currently asking for. Donors are matched against this list.</p>
      </div>

      {error && <div className="error-text">{error}</div>}

      <form className="ledger-form" onSubmit={handleAdd}>
        <input
          className="ledger-input ledger-input--wide"
          placeholder="Item needed — e.g. Winter jackets"
          value={form.item_label}
          onChange={(e) => setForm({ ...form, item_label: e.target.value })}
        />
        <select className="ledger-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          className="ledger-input ledger-input--narrow"
          type="number"
          min="1"
          placeholder="Qty"
          value={form.quantity_needed}
          onChange={(e) => setForm({ ...form, quantity_needed: e.target.value })}
        />
        <select className="ledger-input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <input
          className="ledger-input"
          type="date"
          value={form.expiry_date}
          onChange={(e) => setForm({ ...form, expiry_date: e.target.value })}
        />
        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? "Adding…" : "Log need"}
        </button>
      </form>

      {loading && <p className="muted">Loading…</p>}

      {!loading && demands.length === 0 && (
        <div className="empty-state">
          No open needs logged yet. Add your first entry above — this is what donors will be matched against.
        </div>
      )}

      {!loading && demands.length > 0 && (
        <div className="ledger">
          {demands.map((d, i) => (
            <div className={`ledger-entry ledger-entry--${d.priority}`} key={d.id}>
              <span className="ledger-entry__num">{String(i + 1).padStart(2, "0")}</span>
              <div className="ledger-entry__body">
                <div className="ledger-entry__title">{d.item_label}</div>
                <div className="ledger-entry__meta">
                  {d.category} · needs {d.quantity_needed}
                  {d.expiry_date ? ` · expires ${new Date(d.expiry_date).toLocaleDateString()}` : ""}
                </div>
              </div>
              <select
                className="priority-select"
                value={d.priority}
                onChange={(e) => handlePriorityChange(d.id, e.target.value)}
              >
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <button
                className="ledger-entry__action"
                onClick={() => handleFulfill(d.id)}
                disabled={busyId === d.id}
                title="Mark this need as fulfilled"
              >
                Mark fulfilled
              </button>
              <button
                className="icon-btn"
                onClick={() => handleDelete(d.id)}
                disabled={busyId === d.id}
                title="Remove this entry"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
