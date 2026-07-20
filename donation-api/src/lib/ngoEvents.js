// ============================================================
// Real-time push to the NGO portal via Server-Sent Events (SSE).
// Simpler than WebSockets for this one-directional case (server -> browser
// only): the browser opens one long-lived GET connection per logged-in NGO,
// and whenever a new donation gets matched to that NGO, we write an event
// straight down that connection - no polling, no refresh needed.
// ============================================================

const subscribers = new Map(); // ngoId -> Set<res>

export function subscribe(ngoId, res) {
  if (!subscribers.has(ngoId)) subscribers.set(ngoId, new Set());
  subscribers.get(ngoId).add(res);
}

export function unsubscribe(ngoId, res) {
  subscribers.get(ngoId)?.delete(res);
  if (subscribers.get(ngoId)?.size === 0) subscribers.delete(ngoId);
}

/** Pushes an event to every open connection for this NGO, if any are connected right now. */
export function publishToNgo(ngoId, eventType, data) {
  const conns = subscribers.get(ngoId);
  if (!conns || conns.size === 0) return; // no one's listening right now - that's fine, they'll see it on next load

  const payload = `event: ${eventType}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of conns) {
    res.write(payload);
  }
}
