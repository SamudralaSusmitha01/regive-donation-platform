import { Building2, MapPin } from "lucide-react";
import CategoryTag from "./CategoryTag.jsx";
import "./MatchResults.css";

/**
 * MatchResults
 *
 * Shows the donor which NGOs their confirmed cart matched with, ranked by
 * fit, with a plain-English reason for each item (Module 2's "match
 * transparency" requirement). Data comes from POST /api/match.
 */
export default function MatchResults({ matches, error, onRetry, onSelectNgo, onJoinWaitlist }) {
  if (error) {
    return (
      <div className="match-results__error">
        <p>Couldn't reach the matching service: {error}</p>
        <button className="match-results__retry" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }

  if (!matches || matches.length === 0) {
    return (
      <div className="match-results">
        <h2 className="match-results__title">No NGOs matched yet</h2>
        <p className="match-results__empty">
          No NGO currently needs these items right now. Join the waiting list
          and we'll notify you as soon as a match comes up.
        </p>
        <button className="match-results__footer" onClick={onJoinWaitlist}>
          Join waiting list
        </button>
      </div>
    );
  }

  return (
    <div className="match-results">
      <h2 className="match-results__title">Matched NGOs</h2>
      <p className="match-results__subtitle">
        Ranked by fit — pick one to schedule a pickup.
      </p>

      {matches.map((m) => (
        <div className="match-card" key={m.ngoId}>
          <div className="match-card__top">
            <span className="match-card__name">
              <Building2 size={15} strokeWidth={2.25} />
              {m.ngoName}
            </span>
            <span className="match-card__score">{Math.round(m.overallScore)}% match</span>
          </div>
          {m.distanceKm != null ? (
            <div className="match-card__distance">
              <MapPin size={13} strokeWidth={2.25} />
              {m.distanceKm < 1 ? "Less than 1 km away" : `${m.distanceKm} km away`}
            </div>
          ) : (
            <div className="match-card__distance match-card__distance--unknown">
              <MapPin size={13} strokeWidth={2.25} />
              Distance unavailable - enable location to see how far this NGO is
            </div>
          )}
          <div className="match-card__why">
  <h4>Why this NGO?</h4>

  <ul>
    {[
      ...new Set(
        m.matchedItems.flatMap((item) => item.reasons)
      ),
    ].map((reason, index) => (
      <li key={index}>{reason}</li>
    ))}
  </ul>
</div>

<div className="match-card__items">
  <h4>Matched Items</h4>

  {m.matchedItems.map((item, i) => (
    <div className="match-card__item" key={i}>
      <div className="match-card__item-top">
        <span className="match-card__item-label">
          {item.itemLabel}
        </span>

        <CategoryTag
          category={item.category}
          size="sm"
        />
      </div>

      <div className="match-card__reasons">
        {item.reasons.map((reason, idx) => (
          <div key={idx}>• {reason}</div>
        ))}
      </div>
    </div>
  ))}
</div>
          <button className="match-card__select" onClick={() => onSelectNgo(m)}>
            Schedule pickup with {m.ngoName}
          </button>
        </div>
      ))}
    </div>
  );
}
