import { fetchSettings } from "./lib/settingsApi";
import DonorLogin from "./components/DonorLogin";
import GoogleTranslate from "./components/GoogleTranslate";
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
import DetectionPreview from "./components/DetectionPreview.jsx";
import MyProfile from "./components/MyProfile";
import Settings from "./components/Settings";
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
  const [packagingChecklist, setPackagingChecklist] = useState(null);
const [screen, setScreen] = useState("login");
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
  const [detectionPreview, setDetectionPreview] = useState(null);
const [appSettings, setAppSettings] = useState({
  email: localStorage.getItem("regive_donor_email") || "",
  language: "English",
  darkMode: false,
  notifications: true
});

// useEffect(() => {
//   document.body.classList.toggle(
//     "dark-mode",
//     appSettings.darkMode
//   );
// }, [appSettings.darkMode]);
useEffect(() => {
  document.documentElement.classList.remove("dark-mode");
  document.body.classList.remove("dark-mode");
  document.documentElement.style.background = "";
  document.body.style.background = "";
  document.body.style.color = "";
}, []);
useEffect(() => {
  const email = localStorage.getItem("regive_donor_email");

  if (!email) return;

  const loadAppSettings = async () => {
    try {
      const data = await fetchSettings(email);

      if (data) {
        setAppSettings({
          email: data.email,
          language: data.language || "English",
          darkMode: Boolean(data.dark_mode),
          notifications: Boolean(data.notifications)
        });
      }
    } catch (err) {
      console.error("Failed to load app settings:", err);
    }
  };

  loadAppSettings();
}, []);

const handleCaptureDone = async (photos) => {
  setScreen("detecting");
  setDetectionError(null);

  try {
    const results = await runDetection(photos);

    // Save full detection result
    setDetectionPreview(results);

    // Keep ItemCart data
    const allItems = results.flatMap(result => result.items);
    setDetectedItems(allItems);

    // Show Preview Screen
    setScreen("preview");
  } catch (err) {
    console.error(err);

    setDetectionError(err.message);
    setDetectedItems([]);

    // Still allow manual editing
    setScreen("cart");
  }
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

setPackagingChecklist(result.packagingChecklist);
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
    <GoogleTranslate />

    {showProgress && <StepProgress currentIndex={stepIndex} />}

    {renderScreen()}
  </>
);

  function renderScreen() {
    if (screen === "login") {
  return (
    <DonorLogin
      onLogin={() => setScreen("start")}
    />
  );
}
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
    if (screen === "preview") {

  if (!detectionPreview || detectionPreview.length === 0) {
    return <div>No detections found.</div>;
  }

  const preview = detectionPreview[0];

  return (
    <div className="screen-enter">
      <DetectionPreview
        photo={preview.photo}
        detections={preview.detections}
        items={preview.items}
        onContinue={() => setScreen("cart")}
      />
    </div>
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

      {packagingChecklist && (
        <div
          style={{
            maxWidth: "900px",
            margin: "30px auto",
            background: "#fff",
            borderRadius: "15px",
            padding: "25px",
            boxShadow: "0 10px 30px rgba(0,0,0,.08)"
          }}
        >
          {/* <h2>📦 Packaging Checklist</h2>

          {Object.entries(packagingChecklist).map(([category, steps]) => (
            <div key={category} style={{ marginBottom: "20px" }}>
              <h3>{category.toUpperCase()}</h3>

              <ul>
                {steps.map((step, index) => (
                  <li key={index}>✅ {step}</li>
                ))} */}
              {/* </ul> */}
            {/* </div>
          ))} */}
        </div>
      )}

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
if (screen === "profile") {
  return (
    <MyProfile
      onBack={() => setScreen("dashboard")}
    />
  );
}

if (screen === "settings") {
  return (
    <Settings
  settings={appSettings}
  setSettings={setAppSettings}
  onBack={() => setScreen("dashboard")}
  onLogout={() => setScreen("login")}
/>
  );
}


  if (screen === "dashboard") {
  return (
    <DonorDashboard
      onBack={() => setScreen("start")}
      onTrack={(donation) => {
        setTrackingDonation(donation);
        setScreen("tracking");
      }}
      onProfile={() => setScreen("profile")}
      onSettings={() => setScreen("settings")}
    />
  );
}

   return (
  <div className="screen-enter">

    <Hero
  onOpenCamera={() => setScreen("camera")}
/>

    <div id="live-requests">
  <DemandHighlights />
</div>

    <section className="home-actions">

      <h2>Start Donating</h2>

      <p>
        Ready to help someone? Capture your donation and let AI find
        the best NGO.
      </p>

      <div className="home-buttons">

        <button
          className="primary-btn"
          onClick={() => setScreen("camera")}
        >
          📷 Open Camera
        </button>

        <button
          className="secondary-btn"
          onClick={() => setScreen("dashboard")}
        >
          📦 My Donations
        </button>

      </div>

    </section>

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
