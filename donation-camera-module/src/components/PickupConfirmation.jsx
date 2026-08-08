import "./PickupScheduler.css";
import PackagingChecklist from "./PackagingChecklist.jsx";
import ImpactCard from "./ImpactCard.jsx";

export default function PickupConfirmation({
  result,
  items,
  onStartOver,
  onTrack,
}) {
  const dateLabel = new Date(result.pickupDate).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="pickup-confirmation">

      {/* Header */}
      <div className="confirmation-header">

        <div className="confirmation-success-icon">
          🎉
        </div>

        <h1 className="confirmation-title">
          Pickup Scheduled Successfully!
        </h1>

        <p className="confirmation-subtitle">
          Thank you for donating.
          <br />
          <strong>{result.ngoName}</strong> will collect your donation during
          the selected pickup slot.
        </p>

      </div>

      {/* Pickup Details */}
      <div className="confirmation-details-card">

        <h3>Pickup Details</h3>

        <div className="pickup-confirmation__row">
          <span>📅 Pickup Date</span>
          <strong>{dateLabel}</strong>
        </div>

        <div className="pickup-confirmation__row">
          <span>🕒 Time Slot</span>
          <strong>{result.pickupSlot}</strong>
        </div>

        <div className="pickup-confirmation__row">
          <span>🏢 NGO Partner</span>
          <strong>{result.ngoName}</strong>
        </div>

        <div className="pickup-confirmation__row">
          <span>🆔 Reference ID</span>
          <strong>{result.submissionId.slice(0, 8)}</strong>
        </div>

      </div>

      {/* Donation Impact */}
      <h3 className="confirmation-section-title">
        🌍 Donation Impact
      </h3>

      <ImpactCard items={items} />

      {/* Packaging Checklist */}
      <h3 className="confirmation-section-title">
        📦 Before Pickup
      </h3>

      <PackagingChecklist items={items} />

      {/* Buttons */}
      <div className="confirmation-buttons">

        {onTrack && (
          <button
            className="track-btn"
            onClick={() => onTrack(result)}
          >
            Track Donation
          </button>
        )}

        <button
          className="donate-again-btn"
          onClick={onStartOver}
        >
          Donate Again
        </button>

      </div>

    </div>
  );
}