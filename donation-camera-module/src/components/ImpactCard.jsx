import { estimateImpact } from "../lib/impactEstimator";
import "./ImpactCard.css";

export default function ImpactCard({ items }) {
  const impact = estimateImpact(items);

  return (
    <div className="impact-card">
      <div className="impact-card__title">
        🌍 Estimated Donation Impact
      </div>

      <div className="impact-grid">
        <div className="impact-box">
          <div className="impact-value">{impact.people}</div>
          <div className="impact-label">People Helped</div>
        </div>

        <div className="impact-box">
          <div className="impact-value">{impact.waste} kg</div>
          <div className="impact-label">Waste Diverted</div>
        </div>

        <div className="impact-box">
          <div className="impact-value">{impact.carbon} kg</div>
          <div className="impact-label">CO₂ Saved</div>
        </div>

        <div className="impact-box impact-score">
          <div className="impact-value">{impact.score}</div>
          <div className="impact-label">Impact Score</div>
        </div>
      </div>
    </div>
  );
}