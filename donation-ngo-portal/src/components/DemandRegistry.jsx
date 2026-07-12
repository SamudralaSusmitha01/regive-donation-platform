import { useState, useEffect } from "react";
import { listDemands, createDemand, updateDemand, deleteDemand } from "../lib/api.js";

const CATEGORIES = ["clothing", "food", "books", "electronics", "furniture", "utensils", "other"];
const PRIORITIES = ["low", "medium", "high", "urgent"];

export default function DemandRegistry({ ngo }) {
  const [demands, setDemands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ category: "clothing", item_label: "", quantity_needed: "", priority: "medium", expiry_date: "" });
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    listDemands(ngo.id)
      .then(setDemands)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(load, [ngo.id]);

  const handleAdd = async () => {
    if (!form.item_label.trim() || !form.quantity_needed) return;
    setSaving(true);
    setError(null);
    try {
      await createDemand({
        ngo_id: ngo.id,
        category: form.category,
        item_label: form.item_label,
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

  const handleDelete = async (id) => {
    try {
      await deleteDemand(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h3 style={{ marginBottom: 4 }}>Demand registry</h3>
      <p style={{ color: "#666", fontSize: 13, marginBottom: 16 }}>
        List what your organization currently needs — donors are matched against this.
      </p>

      {error && <div className="error-text">{error}</div>}

      <div className="demand-form">
        <input
          className="field"
          style={{ margin: 0 }}
          placeholder="Item needed (e.g. Winter jackets)"
          value={form.item_label}
          onChange={(e) => setForm({ ...form, item_label: e.target.value })}
        />
        <select className="field" style={{ margin: 0 }} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          className="field"
          style={{ margin: 0 }}
          type="number"
          min="1"
          placeholder="Qty"
          value={form.quantity_needed}
          onChange={(e) => setForm({ ...form, quantity_needed: e.target.value })}
        />
        <select className="field" style={{ margin: 0 }} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <button className="btn-primary" onClick={handleAdd} disabled={saving}>
          {saving ? "Adding…" : "Add"}
        </button>
      </div>

      {loading && <p style={{ color: "#888" }}>Loading…</p>}

      {!loading && demands.length === 0 && (
        <div className="empty-state">No demands listed yet. Add your first one above.</div>
      )}

      {!loading && demands.length > 0 && (
        <table className="demand-table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Category</th>
              <th>Qty needed</th>
              <th>Priority</th>
              <th>Expiry</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {demands.map((d) => (
              <tr key={d.id}>
                <td>{d.item_label}</td>
                <td>{d.category}</td>
                <td>{d.quantity_needed}</td>
                <td>
                  <select
                    className={`priority-badge priority-${d.priority}`}
                    style={{ border: "none", cursor: "pointer" }}
                    value={d.priority}
                    onChange={(e) => handlePriorityChange(d.id, e.target.value)}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </td>
                <td>{d.expiry_date ? new Date(d.expiry_date).toLocaleDateString() : "—"}</td>
                <td>
                  <button className="icon-btn" onClick={() => handleDelete(d.id)} title="Remove">
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
