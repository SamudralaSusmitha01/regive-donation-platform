import TrackingTimeline from "./TrackingTimeline";
import "./DonationTracking.css";

export default function DonationTracking({ donation, onBack }) {
  return (
    <div className="tracking-page">

      <button className="tracking-back" onClick={onBack}>
        ← Back
      </button>

      <h1>Donation Tracking</h1>

      <div className="tracking-layout">

        <div className="tracking-left">
          <h3>Donation Journey</h3>

          <TrackingTimeline status={donation.status} />
        </div>

        <div className="tracking-right">

          <h3>Donation Details</h3>

          <p><b>NGO:</b> {donation.ngoName}</p>

          <p><b>Status:</b> {donation.status}</p>

          <p><b>Pickup:</b> {donation.pickup_date}</p>

          <p>
            <b>Items:</b>{" "}
            {donation.items.map(item => item.label).join(", ")}
          </p>

        </div>

      </div>

    </div>
  );
}