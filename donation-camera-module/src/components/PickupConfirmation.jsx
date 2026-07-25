import "./PickupScheduler.css";
import PackagingChecklist from "./PackagingChecklist.jsx";

export default function PickupConfirmation({ result, items, onStartOver, onTrack }) {
  const dateLabel = new Date(result.pickupDate).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric"
  });

  return (
    <div className="pickup-confirmation">
      <div className="pickup-confirmation__title">Pickup scheduled</div>
      <p style={{ color: "var(--color-ink-soft)", fontSize: 14 }}>{result.ngoName} will collect your donation.</p>

      <div className="pickup-confirmation__card">
        <div className="pickup-confirmation__row">
          <span>Date</span>
          <span>{dateLabel}</span>
        </div>
        <div className="pickup-confirmation__row">
          <span>Time</span>
          <span>{result.pickupSlot}</span>
        </div>
        <div className="pickup-confirmation__row">
          <span>NGO</span>
          <span>{result.ngoName}</span>
        </div>
        <div className="pickup-confirmation__row">
          <span>Reference</span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>{result.submissionId.slice(0, 8)}</span>
        </div>
      </div>

      <PackagingChecklist items={items} />

      <div
  style={{
    display: "flex",
    gap: "12px",
    justifyContent: "center",
    marginTop: "20px"
  }}
>
  <button
    onClick={onTrack}
    style={{
      padding: "12px 24px",
      borderRadius: 999,
      border: "none",
      background: "#2563eb",
      color: "#fff",
      fontWeight: 600,
      cursor: "pointer"
    }}
  >
    Track Donation
  </button>

  <button
    onClick={onStartOver}
    style={{
      padding: "12px 24px",
      borderRadius: 999,
      border: "none",
      background: "var(--color-forest)",
      color: "#fff",
      fontWeight: 600,
      cursor: "pointer"
    }}
  >
    Donate Again
  </button>
</div>
    </div>
  );
}
