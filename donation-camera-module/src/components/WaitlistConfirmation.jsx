import { CheckCircle2 } from "lucide-react";
import "./PickupScheduler.css";

export default function WaitlistConfirmation({
  result,
  items,
  onStartOver,
}) {
  return (
    <div className="confirmation-page">
      <div className="confirmation-card">

        <div className="confirmation-icon">
          <CheckCircle2 size={70} color="#4F46E5" />
        </div>

        <h1 className="confirmation-title">
          You're on the Waiting List
        </h1>

        <p className="confirmation-subtitle">
          Your donation has been saved successfully.
          We'll notify you immediately when an NGO needs
          these items.
        </p>

        <div className="confirmation-summary">

          <div className="confirmation-row">
            <span>Status</span>
            <strong>Pending Match</strong>
          </div>

          <div className="confirmation-row">
            <span>Items</span>
            <strong>
              {items
                .map((i) => `${i.quantity} × ${i.label}`)
                .join(", ")}
            </strong>
          </div>

          <div className="confirmation-row">
            <span>Reference</span>
            <strong className="confirmation-reference">
              {result.submissionId.slice(0, 8).toUpperCase()}
            </strong>
          </div>

        </div>

        <div className="confirmation-note">
          📧 A confirmation email has been sent.
          <br />
          We'll contact you as soon as a matching NGO is found.
        </div>

        <div className="confirmation-actions">

          <button
            className="confirmation-secondary-btn"
            onClick={() => window.location.reload()}
          >
            View My Donations
          </button>

          <button
            className="confirmation-primary-btn"
            onClick={onStartOver}
          >
            Donate Again
          </button>

        </div>

      </div>
    </div>
  );
}