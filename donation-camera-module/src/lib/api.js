const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

/**
 * Sends the confirmed donor cart to the matching engine.
 * cartItems: [{ category, label, quantity }]
 * donorLocation: { latitude, longitude } (optional)
 */
export async function matchCart(cartItems, donorLocation) {
  const items = cartItems.map((i) => ({
    category: i.category,
    label: i.label,
    quantity: i.quantity
  }));

  const res = await fetch(`${API_URL}/api/match`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, donorLocation: donorLocation || undefined })
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Matching request failed (${res.status})`);
  }

  const data = await res.json();
  return data.matches; // [{ ngoId, ngoName, overallScore, matchedItems, ... }]
}

/**
 * Saves a donor's cart to the waiting list when no NGO currently needs it.
 */
export async function createWaitlistEntry({ donor, items }) {
  const res = await fetch(`${API_URL}/api/submissions/waitlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      donor,
      items: items.map((i) => ({
        category: i.category,
        label: i.label,
        quantity: i.quantity,
        confidence: i.confidence ?? null
      }))
    })
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Waitlist request failed (${res.status})`);
  }

  return res.json();
}

/**
 * Fetches every open NGO demand, so the donor app can show "what's needed
 * right now" before the donor even opens the camera.
 */
export async function fetchOpenDemands() {
  const res = await fetch(`${API_URL}/api/demands`);

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Failed to fetch demands (${res.status})`);
  }

  return res.json();
}

/**
 * Fetches every submission a donor has made, for the status dashboard.
 */
export async function fetchDonorSubmissions(donorEmail) {
  const res = await fetch(`${API_URL}/api/submissions?donorEmail=${encodeURIComponent(donorEmail)}`);

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Failed to fetch submissions (${res.status})`);
  }

  const data = await res.json();
  return data.submissions;
}

/**
 * Creates the final submission: donor info, items, chosen NGO, and pickup slot.
 */
export async function createSubmission({ donor, items, ngoId, pickupDate, pickupSlot }) {
  const res = await fetch(`${API_URL}/api/submissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      donor,
      items: items.map((i) => ({
        category: i.category,
        label: i.label,
        quantity: i.quantity,
        confidence: i.confidence ?? null
      })),
      ngoId,
      pickupDate,
      pickupSlot
    })
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Scheduling request failed (${res.status})`);
  }

  return res.json();
}
// export async function donorLogin(email, password) {
//   const response = await fetch("http://localhost:4000/api/donor/login", {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json",
//     },
//     body: JSON.stringify({
//       email,
//       password,
//     }),
//   });

//   if (!response.ok) {
//     throw new Error("Invalid email or password");
//   }

//   return response.json();
// }
export async function donorLogin(email, password) {
  const response = await fetch("http://localhost:4000/api/donor/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error);
  }

  return data;
}
// ==================== ADMIN METRICS ====================

export async function fetchAdminMetrics(token) {
  const response = await fetch(`${API_URL}/api/admin/metrics`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error || "Failed to fetch admin metrics");
  }

  return data;
}