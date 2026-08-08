import "./ImpactMetrics.css";
import { Heart, Building2, Users, Recycle } from "lucide-react";

export default function ImpactMetrics({ submissions = [] }) {
  const totalDonations = submissions.length;

  const ngoSet = new Set(
    submissions
      .map((s) => s.ngoName)
      .filter(Boolean)
  );

  const ngosHelped = ngoSet.size;

  const totalItems = submissions.reduce((sum, sub) => {
    return (
      sum +
      (sub.items || []).reduce(
        (itemSum, item) => itemSum + Number(item.quantity || 0),
        0
      )
    );
  }, 0);

  // Demo estimate
  const familiesHelped = totalItems;

  // Demo estimate
  const wasteSaved = (totalItems * 1.8).toFixed(1);

  return (
    <div className="impact-card">
      <h2 className="impact-title">Your Donation Impact</h2>

      <div className="impact-grid">

        <div className="impact-box">
          <Heart size={26} />
          <h3>{totalDonations}</h3>
          <p>Donations</p>
        </div>

        <div className="impact-box">
          <Building2 size={26} />
          <h3>{ngosHelped}</h3>
          <p>NGOs Helped</p>
        </div>

        <div className="impact-box">
          <Users size={26} />
          <h3>{familiesHelped}</h3>
          <p>Families Supported</p>
        </div>

        <div className="impact-box">
          <Recycle size={26} />
          <h3>{wasteSaved} kg</h3>
          <p>Waste Diverted</p>
        </div>

      </div>
    </div>
  );
}