import { Building2, MapPin, HeartHandshake, Bell, CheckCircle } from "lucide-react";
import CategoryTag from "./CategoryTag";
import "./MatchResults.css";

export default function MatchResults({
  matches,
  error,
  onRetry,
  onSelectNgo,
  onJoinWaitlist,
}) {

  if (error) {
    return (
      <div className="match-error">

        <h2>Something went wrong</h2>

        <p>{error}</p>

        <button
          className="match-primary-btn"
          onClick={onRetry}
        >
          Try Again
        </button>

      </div>
    );
  }

  if (!matches || matches.length === 0) {
    return (
      <div className="match-empty-page">

        <div className="match-empty-card">

          <HeartHandshake
            size={70}
            color="#4F46E5"
          />

          <h2>No NGOs Matched Yet</h2>

          <p className="match-empty-text">
            We couldn't find an NGO that currently needs
            your donated items.
          </p>

          <p className="match-empty-subtext">
            Join the waiting list and we'll automatically
            notify you as soon as a matching NGO requests
            these items.
          </p>

          <div className="match-benefits">

            <div>
              <Bell size={18}/>
              Instant notification
            </div>

            <div>
              ✅ AI-powered matching
            </div>

            <div>
              ✅ Donation safely saved
            </div>

          </div>

          <button
            className="match-primary-btn"
            onClick={onJoinWaitlist}
          >
            Join Waiting List
          </button>

        </div>

      </div>
    );
  }

  return (

    <div className="match-page">

      <div className="match-header">

        <HeartHandshake
          size={65}
          color="#4F46E5"
        />

        <h1>
          We Found a Match!
        </h1>

        <p>
          Great news! These NGOs currently need your
          donated items. Choose one to schedule
          a pickup.
        </p>

      </div>

      {matches.map((m) => (

        <div
          className="match-card"
          key={m.ngoId}
        >

          <div className="match-card-header">

            <div>

              <div className="match-ngo-name">

                <Building2 size={22}/>

                {m.ngoName}

              </div>

              <div className="match-distance">

                <MapPin size={16}/>

                {m.distanceKm != null
                  ? (m.distanceKm < 1
                      ? "Less than 1 km away"
                      : `${m.distanceKm} km away`)
                  : "Distance unavailable"}

              </div>

            </div>

            <div className="match-score">

              {Math.round(m.overallScore)}%

            </div>

          </div>

          <div className="match-section">

            <h3>Why this NGO?</h3>

<div className="match-card__reasons">
  <div>✓ Category matched</div>
  <div>✓ Excellent quantity match</div>
  <div>✓ High priority requirement</div>
</div>

<hr />

<h3>Donation Details</h3>

<div className="donation-details">

  {m.matchedItems.map((item) => (
    <div className="donation-row" key={item.itemLabel}>

      <div>
        <strong>{item.itemLabel}</strong>
      </div>

      <div>
        Qty: {item.quantity}
      </div>

      <CategoryTag
        category={item.category}
        size="sm"
      />

    </div>
  ))}

</div>
          </div>

          <button
            className="match-primary-btn"
            onClick={() => onSelectNgo(m)}
          >
            Schedule Pickup
          </button>

        </div>

      ))}

    </div>

  );
}