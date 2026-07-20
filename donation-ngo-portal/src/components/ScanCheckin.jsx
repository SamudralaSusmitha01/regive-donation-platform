import { useState, useEffect } from "react";
import { checkInScan } from "../lib/api.js";

const STAGE_LABELS = {
  collected: "Collected",
  delivered: "Delivered"
};

/**
 * Rendered when someone scans a QR code and lands on /scan/:submissionId/:stage?token=...
 * Runs the check-in automatically on load - no login, no button, just a scan.
 */
export default function ScanCheckin({ submissionId, stage, token }) {
  const [state, setState] = useState("checking"); // checking | done | already | error
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!submissionId || !stage || !token) {
      setState("error");
      setError("This scan link looks incomplete. Please rescan the QR code.");
      return;
    }
    checkInScan(submissionId, stage, token)
      .then((result) => {
        setState(result.alreadyDone ? "already" : "done");
      })
      .catch((err) => {
        setState("error");
        setError(err.message);
      });
  }, [submissionId, stage, token]);

  return (
    <div className="scan-screen">
      <div className="scan-card">
        {state === "checking" && (
          <>
            <div className="scan-spinner" />
            <p className="scan-status">Checking in…</p>
          </>
        )}

        {state === "done" && (
          <>
            <div className="scan-icon scan-icon--success">✓</div>
            <h1 className="scan-title">Marked as {STAGE_LABELS[stage] || stage}</h1>
            <p className="scan-subtitle">This donation's status has been updated automatically.</p>
          </>
        )}

        {state === "already" && (
          <>
            <div className="scan-icon scan-icon--neutral">✓</div>
            <h1 className="scan-title">Already marked as {STAGE_LABELS[stage] || stage}</h1>
            <p className="scan-subtitle">No changes needed - this was already recorded.</p>
          </>
        )}

        {state === "error" && (
          <>
            <div className="scan-icon scan-icon--error">✕</div>
            <h1 className="scan-title">Couldn't check in</h1>
            <p className="scan-subtitle">{error}</p>
          </>
        )}
      </div>
    </div>
  );
}
