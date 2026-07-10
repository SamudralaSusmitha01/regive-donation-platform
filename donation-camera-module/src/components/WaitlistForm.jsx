import { useState } from "react";
import "./PickupScheduler.css";

/**
 * WaitlistForm
 *
 * Shown when the matching engine found no NGO for the donor's cart.
 * Collects contact details (so we can notify them later) and saves the
 * cart via POST /api/submissions/waitlist — nothing is lost, and the
 * donation now shows up as "pending" on the donor's status dashboard.
 */
export default function WaitlistForm({ onSubmit, onBack, submitting, error }) {
  const [donor, setDonor] = useState({ name: "", email: "", phone: "", address: "" });

  const canSubmit = donor.name.trim() && donor.email.trim();

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({ donor });
  };

  return (
    <div className="pickup-scheduler">
      <h2 className="pickup-scheduler__title">Join the waiting list</h2>
      <p className="pickup-scheduler__subtitle">
        No NGO needs these items right now — leave your details and we'll notify you the moment one does.
      </p>

      <div className="pickup-scheduler__section-label">Your details</div>
      <input
        className="pickup-scheduler__field"
        placeholder="Full name"
        value={donor.name}
        onChange={(e) => setDonor({ ...donor, name: e.target.value })}
      />
      <input
        className="pickup-scheduler__field"
        placeholder="Email"
        type="email"
        value={donor.email}
        onChange={(e) => setDonor({ ...donor, email: e.target.value })}
      />
      <input
        className="pickup-scheduler__field"
        placeholder="Phone (optional)"
        value={donor.phone}
        onChange={(e) => setDonor({ ...donor, phone: e.target.value })}
      />
      <input
        className="pickup-scheduler__field"
        placeholder="Address (optional)"
        value={donor.address}
        onChange={(e) => setDonor({ ...donor, address: e.target.value })}
      />

      {error && <div className="pickup-scheduler__error">{error}</div>}

      <div className="pickup-scheduler__footer" style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          onClick={onBack}
          style={{ background: "var(--color-paper)", color: "var(--color-ink)", border: "1px solid var(--color-border)", flex: "0 0 auto", width: "auto", padding: "13px 18px" }}
        >
          Back
        </button>
        <button onClick={handleSubmit} disabled={!canSubmit || submitting} style={{ flex: 1 }}>
          {submitting ? "Saving…" : "Join waiting list"}
        </button>
      </div>
    </div>
  );
}
