import "./PickupScheduler.css";

export default function WaitlistConfirmation({ result, items, onStartOver }) {
  return (
    <div className="pickup-confirmation">
      <div className="pickup-confirmation__title">You're on the waiting list</div>
      <p style={{ color: "var(--color-ink-soft)", fontSize: 14 }}>
        We'll notify you as soon as an NGO needs these items.
      </p>

      <div className="pickup-confirmation__card">
        <div className="pickup-confirmation__row">
          <span>Status</span>
          <span>Pending match</span>
        </div>
        <div className="pickup-confirmation__row">
          <span>Items</span>
          <span>{items.map((i) => `${i.quantity}x ${i.label}`).join(", ")}</span>
        </div>
        <div className="pickup-confirmation__row">
          <span>Reference</span>
          <span style={{ fontFamily: "var(--font-mono)", fontSize: 12.5 }}>{result.submissionId.slice(0, 8)}</span>
        </div>
      </div>

      <button
        onClick={onStartOver}
        style={{
          marginTop: 20,
          padding: "12px 24px",
          borderRadius: 999,
          border: "none",
          background: "var(--color-forest)",
          color: "#fff",
          fontFamily: "var(--font-body)",
          fontWeight: 600,
          fontSize: 15,
          cursor: "pointer"
        }}
      >
        Donate again
      </button>
    </div>
  );
}
