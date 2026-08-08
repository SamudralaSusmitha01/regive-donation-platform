import { useState } from "react";
import { BellRing } from "lucide-react";
import "./PickupScheduler.css";

export default function WaitlistForm({
  onSubmit,
  onBack,
  submitting,
  error,
}) {
  const [donor, setDonor] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });

  const canSubmit =
    donor.name.trim() !== "" && donor.email.trim() !== "";

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSubmit({ donor });
  };

  return (
    <div className="waitlist-page">
      <div className="waitlist-card">
        <div className="waitlist-icon">
          <BellRing size={64} color="#4F46E5" />
        </div>

        <h2 className="pickup-scheduler__title">
          Join the Waiting List
        </h2>

        <p className="pickup-scheduler__subtitle">
          We couldn't find an NGO that currently needs your donated
          items. Leave your details and we'll notify you immediately
          when a match is found.
        </p>

        <div className="pickup-scheduler__section-label">
          Your Details
        </div>

        <input
          className="pickup-scheduler__field"
          placeholder="Full Name"
          value={donor.name}
          onChange={(e) =>
            setDonor({ ...donor, name: e.target.value })
          }
        />

        <input
          className="pickup-scheduler__field"
          type="email"
          placeholder="Email Address"
          value={donor.email}
          onChange={(e) =>
            setDonor({ ...donor, email: e.target.value })
          }
        />

        <input
          className="pickup-scheduler__field"
          placeholder="Phone Number (Optional)"
          value={donor.phone}
          onChange={(e) =>
            setDonor({ ...donor, phone: e.target.value })
          }
        />

        <input
          className="pickup-scheduler__field"
          placeholder="Address (Optional)"
          value={donor.address}
          onChange={(e) =>
            setDonor({ ...donor, address: e.target.value })
          }
        />

        {error && (
          <div className="pickup-scheduler__error">
            {error}
          </div>
        )}

        <div className="waitlist-actions">
          <button
            className="waitlist-back-btn"
            onClick={onBack}
          >
            Back
          </button>

          <button
            className="waitlist-submit-btn"
            onClick={handleSubmit}
            disabled={!canSubmit || submitting}
          >
            {submitting
              ? "Saving..."
              : "Join Waiting List"}
          </button>
        </div>
      </div>
    </div>
  );
}