import { useState, useEffect } from "react";
import { listNgos, registerNgo } from "../lib/api.js";

/**
 * NgoSelector
 *
 * No auth system yet (out of scope for this timeline) - an NGO "logs in"
 * by picking themselves from the list, or registers as a new NGO. This
 * stands in for a real login until Module 4 auth is added.
 */
export default function NgoSelector({ onSelect }) {
  const [ngos, setNgos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showRegister, setShowRegister] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "" });
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    listNgos()
      .then(setNgos)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleRegister = async () => {
    if (!form.name.trim() || !form.email.trim()) return;
    setRegistering(true);
    setError(null);
    try {
      const ngo = await registerNgo(form);
      onSelect(ngo);
    } catch (err) {
      setError(err.message);
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="ngo-selector">
      <div className="ngo-selector__title">NGO Portal</div>
      <div className="ngo-selector__subtitle">Select your organization to continue.</div>

      {error && <div className="error-text">{error}</div>}

      {loading && <p style={{ color: "#888" }}>Loading NGOs…</p>}

      {!loading && ngos.length > 0 && !showRegister && (
        <div className="ngo-selector__list">
          {ngos.map((ngo) => (
            <div className="ngo-selector__item" key={ngo.id} onClick={() => onSelect(ngo)}>
              <div>
                <div className="ngo-selector__item-name">{ngo.name}</div>
                <div className="ngo-selector__item-email">{ngo.email}</div>
              </div>
              <span style={{ color: "#1d6f5c" }}>→</span>
            </div>
          ))}
        </div>
      )}

      {!showRegister && (
        <div className="ngo-selector__divider">
          — or —{" "}
          <span style={{ color: "#1d6f5c", cursor: "pointer", textDecoration: "underline" }} onClick={() => setShowRegister(true)}>
            register a new NGO
          </span>
        </div>
      )}

      {showRegister && (
        <div>
          <input className="field" placeholder="Organization name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="field" placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="field" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <input className="field" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn-primary" onClick={handleRegister} disabled={registering}>
              {registering ? "Registering…" : "Register"}
            </button>
            <button className="btn-secondary" onClick={() => setShowRegister(false)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
