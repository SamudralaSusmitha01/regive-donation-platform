import "./TrackingPage.css";

export default function TrackingPage({ tracking, onBack }) {
  if (!tracking) {
    return (
      <div className="tracking-page">
        <h2>Loading tracking information...</h2>
      </div>
    );
  }

  const stages = [
    "submitted",
    "accepted",
    "packaging",
    "pickup",
    "transit",
    "delivered",
    "completed",
  ];

  const labels = {
    submitted: "Items Submitted",
    accepted: "Accepted by NGO",
    packaging: "Packaging",
    pickup: "Pickup Scheduled",
    transit: "In Transit",
    delivered: "Delivered to NGO",
    completed: "Acknowledged",
  };

  const currentIndex = stages.indexOf(tracking.status);

  return (
    <div className="tracking-page">

      <div className="tracking-header">
        <h1>Donation Tracking</h1>

        <button onClick={onBack}>
          ← Back
        </button>
      </div>

      <div className="tracking-timeline">

        {stages.map((stage, index) => (

          <div
            key={stage}
            className={`timeline-step ${
              index <= currentIndex ? "active" : ""
            }`}
          >
            <div className="circle">
              {index + 1}
            </div>

            <span>
              {labels[stage]}
            </span>

          </div>

        ))}

      </div>

      <div className="tracking-card">

        <h3>Donation Details</h3>

        <p>
          <strong>NGO:</strong> {tracking.ngo}
        </p>

        <p>
          <strong>Item:</strong> {tracking.item}
        </p>

        <p>
          <strong>Current Status:</strong> {labels[tracking.status]}
        </p>

        {tracking.volunteer && (
          <p>
            <strong>Volunteer:</strong> {tracking.volunteer}
          </p>
        )}

      </div>

    </div>
  );
}