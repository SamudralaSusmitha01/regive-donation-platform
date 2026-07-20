import { useEffect, useRef } from "react";
import { ngoEventsUrl } from "./api.js";

/**
 * Opens one live connection to the server and calls onNewMatch whenever a
 * donation gets matched to this NGO - no polling, no manual refresh.
 * EventSource reconnects automatically on its own if the connection drops.
 */
export function useNgoEvents(ngoId, onNewMatch) {
  const callbackRef = useRef(onNewMatch);
  callbackRef.current = onNewMatch; // always call the latest version, without needing to reopen the connection

  useEffect(() => {
    if (!ngoId) return;

    const source = new EventSource(ngoEventsUrl(ngoId));

    source.addEventListener("new_match", (e) => {
      try {
        const data = JSON.parse(e.data);
        callbackRef.current?.(data);
      } catch {
        callbackRef.current?.({});
      }
    });

    // Errors here are usually just transient network blips - EventSource
    // retries on its own, so there's nothing to actively handle.
    source.onerror = () => {};

    return () => source.close();
  }, [ngoId]);
}
