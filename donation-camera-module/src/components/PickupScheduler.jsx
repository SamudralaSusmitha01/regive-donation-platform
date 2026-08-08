import { useState } from "react";
import "./PickupScheduler.css";

const TIME_SLOTS = [
  "9:00 AM - 11:00 AM",
  "11:00 AM - 1:00 PM",
  "1:00 PM - 3:00 PM",
  "3:00 PM - 5:00 PM",
];

function nextNDays(n) {
  const days = [];
  const today = new Date();

  for (let i = 1; i <= n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }

  return days;
}

function formatISODate(date) {
  return date.toISOString().split("T")[0];
}

export default function PickupScheduler({
  ngo,
  onSubmit,
  onBack,
  submitting,
  error,
}) {
  const days = nextNDays(7);

  const [selectedDate, setSelectedDate] = useState(
    formatISODate(days[0])
  );

  const [selectedSlot, setSelectedSlot] = useState(null);

  const [donor, setDonor] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });

  const canSubmit =
    selectedDate &&
    selectedSlot &&
    donor.name.trim() &&
    donor.email.trim();

  const handleSubmit = () => {
    if (!canSubmit) return;

    onSubmit({
      donor,
      pickupDate: selectedDate,
      pickupSlot: selectedSlot,
    });
  };

  return (
    <div className="pickup-page">
      <div className="pickup-card">

        <h2 className="pickup-scheduler__title">
          Schedule Your Pickup
        </h2>

        <p className="pickup-scheduler__subtitle">
          Choose a convenient date and time for your donation pickup.
        </p>

        <div className="pickup-ngo">
          <strong>NGO:</strong> {ngo.ngoName}
        </div>

        <div className="pickup-scheduler__section-label">
          Your Details
        </div>

        <input
          className="pickup-scheduler__field"
          placeholder="Full name"
          value={donor.name}
          onChange={(e) =>
            setDonor({
              ...donor,
              name: e.target.value,
            })
          }
        />

        <input
          className="pickup-scheduler__field"
          type="email"
          placeholder="Email"
          value={donor.email}
          onChange={(e) =>
            setDonor({
              ...donor,
              email: e.target.value,
            })
          }
        />

        <input
          className="pickup-scheduler__field"
          placeholder="Phone"
          value={donor.phone}
          onChange={(e) =>
            setDonor({
              ...donor,
              phone: e.target.value,
            })
          }
        />

        <input
          className="pickup-scheduler__field"
          placeholder="Pickup address"
          value={donor.address}
          onChange={(e) =>
            setDonor({
              ...donor,
              address: e.target.value,
            })
          }
        />

        <div className="pickup-scheduler__section-label">
          Pickup Date
        </div>

        <div className="pickup-scheduler__dates">
          {days.map((d) => {
            const iso = formatISODate(d);

            return (
              <div
                key={iso}
                className={`pickup-scheduler__date-chip ${
                  selectedDate === iso ? "selected" : ""
                }`}
                onClick={() => setSelectedDate(iso)}
              >
                <span className="weekday">
                  {d.toLocaleDateString(undefined, {
                    weekday: "short",
                  })}
                </span>

                <span className="day">
                  {d.getDate()}
                </span>
              </div>
            );
          })}
        </div>

        <div className="pickup-scheduler__section-label">
          Time Slot
        </div>

        <div className="pickup-scheduler__slots">
          {TIME_SLOTS.map((slot) => (
            <div
              key={slot}
              className={`pickup-scheduler__slot ${
                selectedSlot === slot ? "selected" : ""
              }`}
              onClick={() => setSelectedSlot(slot)}
            >
              {slot}
            </div>
          ))}
        </div>

        {error && (
          <div className="pickup-scheduler__error">
            {error}
          </div>
        )}

        <div className="pickup-scheduler__footer">

          <button
            className="pickup-back-btn"
            onClick={onBack}
          >
            ← Back
          </button>

          <button
            className="pickup-confirm-btn"
            onClick={handleSubmit}
            disabled={!canSubmit || submitting}
          >
            {submitting
              ? "Scheduling..."
              : "Confirm Pickup"}
          </button>

        </div>

      </div>
    </div>
  );
}