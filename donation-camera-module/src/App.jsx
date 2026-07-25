import { useState, useEffect } from "react";
import { Sparkles, Search, Camera } from "lucide-react";
import CameraCapture from "./components/CameraCapture.jsx";
import ItemCart from "./components/ItemCart.jsx";
import MatchResults from "./components/MatchResults.jsx";
import PickupScheduler from "./components/PickupScheduler.jsx";
import PickupConfirmation from "./components/PickupConfirmation.jsx";
import WaitlistForm from "./components/WaitlistForm.jsx";
import WaitlistConfirmation from "./components/WaitlistConfirmation.jsx";
import DonorDashboard from "./components/DonorDashboard.jsx";
import StepProgress from "./components/StepProgress.jsx";
import Hero from "./components/Hero.jsx";
import DemandHighlights from "./components/DemandHighlights.jsx";
import Loader from "./components/Loader.jsx";
import { runDetection, preloadModel } from "./lib/serverDetection.js";
import { matchCart, createSubmission, createWaitlistEntry } from "./lib/api.js";
import DonationTracking from "./components/DonationTracking.jsx";
const STEP_INDEX = {
  camera: 0,
  detecting: 1,
  cart: 1,
  matching: 2,
  results: 2,
  scheduling: 3,
  confirmed: 4,
  "waitlist-form": 3,
  waitlisted: 4
};

export default function App() {
  const [screen, setScreen] = useState("start");
  const [detectedItems, setDetectedItems] = useState([]);
  const [confirmedItems, setConfirmedItems] = useState([]);
  const [matches, setMatches] = useState([]);
  const [matchError, setMatchError] = useState(null);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState(null);
  const [confirmation, setConfirmation] = useState(null);
  const [detectionError, setDetectionError] = useState(null);
  const [waitlisting, setWaitlisting] = useState(false);
  const [waitlistError, setWaitlistError] = useState(null);
  const [waitlistResult, setWaitlistResult] = useState(null);
  const [trackingDonation, setTrackingDonation] = useState(null);
  useEffect(() => {
    preloadModel();
  }, []);

  const handleCaptureDone = async (photos) => {
    setScreen("detecting");
    setDetectionError(null);
    try {
      const results = await runDetection(photos);
      setDetectedItems(results);
    } catch (err) {
      console.error("Detection failed:", err);
      setDetectionError(err.message);
      setDetectedItems([]);
    }
    setScreen("cart");
  };

  /** Best-effort browser geolocation - resolves to null instead of rejecting if denied/unavailable/slow. */
  const getDonorLocation = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve(null), // denied or errored - matching still works, just without a distance shown
        { timeout: 5000, maximumAge: 5 * 60 * 1000 }
      );
    });

  const runMatching = async (items) => {
    setScreen("matching");
    setMatchError(null);
    try {
      const donorLocation = await getDonorLocation();
      const results = await matchCart(items, donorLocation);
      setMatches(results);
      setScreen("results");
    } catch (err) {
      setMatchError(err.message);
      setScreen("results");
    }
  };

  const handleCartSubmit = (items) => {
    setConfirmedItems(items);
    runMatching(items);
  };

  const handleSelectNgo = (ngo) => {
    setSelectedNgo(ngo);
    setScheduleError(null);
    setScreen("scheduling");
  };

  const handleScheduleSubmit = async ({ donor, pickupDate, pickupSlot }) => {
    setScheduling(true);
    setScheduleError(null);
    try {
      const result = await createSubmission({
  donor,
  items: confirmedItems,
  ngoId: selectedNgo.ngoId,
  pickupDate,
  pickupSlot
});
console.log("Submission Response:", result);
// Save donor email
localStorage.setItem("regive_donor_email", donor.email);

// Save the latest submission id
localStorage.setItem("latestSubmissionId", result.submissionId);

setConfirmation(result);
setScreen("confirmed");

// 👇 Print what the backend returns



    } catch (err) {
      setScheduleError(err.message);
    } finally {
      setScheduling(false);
    }
  };

  const handleJoinWaitlist = () => {
    setWaitlistError(null);
    setScreen("waitlist-form");
  };

  const handleWaitlistSubmit = async ({ donor }) => {
    setWaitlisting(true);
    setWaitlistError(null);
    try {
      const result = await createWaitlistEntry({ donor, items: confirmedItems });
      localStorage.setItem("regive_donor_email", donor.email);
      setWaitlistResult(result);
      setScreen("waitlisted");
    } catch (err) {
      setWaitlistError(err.message);
    } finally {
      setWaitlisting(false);
    }
  };

  const resetAll = () => {
    setDetectedItems([]);
    setConfirmedItems([]);
    setMatches([]);
    setSelectedNgo(null);
    setConfirmation(null);
    setWaitlistResult(null);
    setWaitlistError(null);
    setScreen("start");
  };

  const stepIndex = STEP_INDEX[screen];
  const showProgress = stepIndex !== undefined && screen !== "camera" && screen !== "dashboard";

  return (
    <>
      {showProgress && <StepProgress currentIndex={stepIndex} />}
      {renderScreen()}
    </>
  );

  function renderScreen() {
    if (screen === "camera") {
      return <CameraCapture onCancel={() => setScreen("start")} onDone={handleCaptureDone} />;
    }

    if (screen === "detecting") {
      return (
        <Loader
          icon={Sparkles}
          text="Identifying items in your photos…"
          subtext="First time may take a few seconds while the model loads."
        />
      );
    }

    if (screen === "cart") {
      return (
        <div className="screen-enter">
          <ItemCart
            initialItems={detectedItems}
            detectionError={detectionError}
            onBack={() => setScreen("camera")}
            onSubmit={handleCartSubmit}
          />
        </div>
      );
    }

    if (screen === "matching") {
      return <Loader icon={Search} text="Finding NGOs that need these items…" />;
    }

    if (screen === "results") {
      return (
        <div className="screen-enter">
          <MatchResults
            matches={matches}
            error={matchError}
            onRetry={() => runMatching(confirmedItems)}
            onSelectNgo={handleSelectNgo}
            onJoinWaitlist={handleJoinWaitlist}
          />
        </div>
      );
    }

    if (screen === "scheduling") {
      return (
        <div className="screen-enter">
          <PickupScheduler
            ngo={selectedNgo}
            onSubmit={handleScheduleSubmit}
            onBack={() => setScreen("results")}
            submitting={scheduling}
            error={scheduleError}
          />
        </div>
      );
    }

    if (screen === "confirmed") {
      return (
        <div className="screen-enter">
          <PickupConfirmation
            result={confirmation}
            items={confirmedItems}
            onStartOver={resetAll}
            onViewDashboard={() => setScreen("dashboard")}
            onTrack={() => setScreen("dashboard")}
          />
        </div>
      );
    }

    if (screen === "waitlist-form") {
      return (
        <div className="screen-enter">
          <WaitlistForm
            onSubmit={handleWaitlistSubmit}
            onBack={() => setScreen("results")}
            submitting={waitlisting}
            error={waitlistError}
          />
        </div>
      );
    }

    if (screen === "waitlisted") {
      return (
        <div className="screen-enter">
          <WaitlistConfirmation
            result={waitlistResult}
            items={confirmedItems}
            onStartOver={resetAll}
            onViewDashboard={() => setScreen("dashboard")}
          />
        </div>
      );
    }
    if (screen === "tracking") {
  return (
    <div className="screen-enter">
      <DonationTracking
        donation={trackingDonation}
        onBack={() => setScreen("dashboard")}
      />
    </div>
  );
}
    if (screen === "dashboard") {
      return (
        <div className="screen-enter">
          <DonorDashboard
  onBack={() => setScreen("start")}
  onTrack={(donation) => {
    setTrackingDonation(donation);
    setScreen("tracking");
  }}
/>
        </div>
      );
    }

    return (
      <div className="screen-enter">
        <Hero />
        <DemandHighlights />
        <div style={styles.start}>
          <div style={styles.startBadge}>Donation platform</div>
          <h1 style={styles.startTitle}>
            Give it a <span style={{ color: "var(--color-marigold)" }}>second life</span>
          </h1>
          <p style={styles.startSubtitle}>
            Photograph what you'd like to donate — we'll match it with an NGO that needs exactly that.
          </p>
          <button className="btn-primary-lg" onClick={() => setScreen("camera")}>
            <Camera size={19} strokeWidth={2.25} style={{ marginRight: 8, verticalAlign: -4 }} />
            Open camera
          </button>
          <div>
            <button className="btn-text-link" onClick={() => setScreen("dashboard")}>
              View my donations
            </button>
          </div>
        </div>
      </div>
    );
  }
}

const styles = {
  start: {
    padding: "28px 28px 40px",
    textAlign: "center"
  },
  startBadge: {
    display: "inline-block",
    fontFamily: "var(--font-mono)",
    fontSize: 11,
    fontWeight: 500,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
    color: "var(--color-forest-dark)",
    background: "var(--color-forest-tint)",
    padding: "5px 12px",
    borderRadius: 999,
    marginBottom: 18
  },
  startTitle: {
    fontFamily: "var(--font-display)",
    fontSize: 34,
    fontWeight: 600,
    color: "var(--color-ink)",
    margin: "0 0 12px",
    lineHeight: 1.12,
    letterSpacing: "-0.015em"
  },
  startSubtitle: {
    color: "var(--color-ink-soft)",
    fontSize: 15,
    lineHeight: 1.55,
    maxWidth: 320,
    margin: "0 auto 32px"
  }
};
