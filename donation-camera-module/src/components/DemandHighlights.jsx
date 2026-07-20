import { useEffect, useState } from "react";
import { getCategoryMeta } from "../lib/categoryMeta.js";
import { fetchOpenDemands } from "../lib/api.js";
import "./DemandHighlights.css";

const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3 };
const PRIORITY_LABEL = { urgent: "Urgent", high: "High need", medium: "Needed", low: "Needed" };

/**
 * DemandHighlights - shows donors what NGOs are actually asking for right
 * now, before they photograph anything. Without this, donors are guessing
 * what's useful; this turns the flow into "give what's needed" instead of
 * "give what I happened to photograph".
 */
export default function DemandHighlights() {
  const [demands, setDemands] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchOpenDemands()
      .then((rows) => {
        const sorted = [...rows].sort((a, b) => {
          const pr = (PRIORITY_RANK[a.priority] ?? 2) - (PRIORITY_RANK[b.priority] ?? 2);
          if (pr !== 0) return pr;
          return new Date(b.created_at) - new Date(a.created_at);
        });
        setDemands(sorted.slice(0, 8));
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return null; // Non-critical panel - fail quietly rather than block the home screen.
  if (demands && demands.length === 0) return null;

  return (
    <div className="demand-highlights">
      <div className="demand-highlights__header">
        <span className="demand-highlights__title">NGOs need these right now</span>
      </div>

      {!demands && (
        <div className="demand-highlights__track">
          {[0, 1, 2].map((i) => (
            <div key={i} className="demand-highlights__card demand-highlights__card--skeleton" />
          ))}
        </div>
      )}

      {demands && demands.length > 0 && (
        <div className="demand-highlights__track">
          {demands.map((d) => {
            const meta = getCategoryMeta(d.category);
            const Icon = meta.icon;
            return (
              <div className="demand-highlights__card" key={d.id}>
                {(d.priority === "urgent" || d.priority === "high") && (
                  <span className={`demand-highlights__badge demand-highlights__badge--${d.priority}`}>
                    {PRIORITY_LABEL[d.priority]}
                  </span>
                )}
                <span className="demand-highlights__icon" style={{ color: meta.color, background: meta.tint }}>
                  <Icon size={17} strokeWidth={2.25} />
                </span>
                <span className="demand-highlights__label">{d.item_label}</span>
                <span className="demand-highlights__ngo">{d.ngo_name}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
