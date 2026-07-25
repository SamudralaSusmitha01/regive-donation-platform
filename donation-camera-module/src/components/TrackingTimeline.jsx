import "./TrackingTimeline.css";

const STEPS = [
  "Submitted",
  "Accepted",
  "Packaging",
  "Ready",
  "Collected",
  "Delivered",
  "Completed"
];

const STATUS_INDEX = {
  pickup_scheduled: 0,
  submitted: 0,
  accepted: 1,
  packaging: 2,
  ready: 3,
  collected: 4,
  delivered: 5,
  acknowledged: 6
};

export default function TrackingTimeline({ status }) {
  const current = STATUS_INDEX[status] ?? 0;

  return (
    <div className="tracking">
      {STEPS.map((step, index) => (
        <div className="tracking-step" key={step}>
          <div
            className={index <= current ? "circle active" : "circle"}
          />

          {index !== STEPS.length - 1 && (
            <div
              className={index < current ? "line active" : "line"}
            />
          )}

          <span>{step}</span>
        </div>
      ))}
    </div>
  );
}