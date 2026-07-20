import { getToken, clearSession } from "./auth.js";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request(path, options = {}, auth = false) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (res.status === 401 && auth) {
    // Session expired or invalid - force back to login rather than showing
    // a confusing stuck screen.
    clearSession();
    window.location.reload();
    return null;
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

// ---------- Auth ----------
export const registerNgo = (payload) =>
  request("/api/ngos", { method: "POST", body: JSON.stringify(payload) });

export const loginNgo = (email, password) =>
  request("/api/ngos/login", { method: "POST", body: JSON.stringify({ email, password }) });

// ---------- Dashboard ----------
export const getNgoStats = (ngoId) => request(`/api/demands/ngo/${ngoId}/stats`, {}, true);

// ---------- Needs (open demands) ----------
export const listDemands = (ngoId) => request(`/api/demands/ngo/${ngoId}`, {}, true);

export const listCompletedDemands = (ngoId) => request(`/api/demands/ngo/${ngoId}/completed`, {}, true);

export const createDemand = (demand) =>
  request("/api/demands", { method: "POST", body: JSON.stringify(demand) }, true);

export const updateDemand = (id, patch) =>
  request(`/api/demands/${id}`, { method: "PATCH", body: JSON.stringify(patch) }, true);

export const deleteDemand = (id) =>
  request(`/api/demands/${id}`, { method: "DELETE" }, true);

export const fulfillDemand = (id) =>
  request(`/api/demands/${id}/fulfill`, { method: "PATCH" }, true);

export const reopenDemand = (id) =>
  request(`/api/demands/${id}/reopen`, { method: "PATCH" }, true);

// ---------- Incoming donations ----------
export const listNgoMatches = (ngoId) => request(`/api/ngos/${ngoId}/matches`, {}, true);

export const updateSubmissionStatus = (submissionId, status) =>
  request(`/api/submissions/${submissionId}/status`, { method: "PATCH", body: JSON.stringify({ status }) }, true);

export const getSubmissionTracking = (submissionId) =>
  request(`/api/submissions/${submissionId}/tracking`, {}, true);

// Public on purpose - scanning a QR code isn't an authenticated NGO-portal
// action, security comes from the opaque token in the URL itself.
export const checkInScan = (submissionId, stage, token) =>
  request(`/api/submissions/${submissionId}/checkin/${stage}?token=${encodeURIComponent(token)}`, {}, false);

export const qrCodeImageUrl = (submissionId, stage) =>
  `${API_URL}/api/submissions/${submissionId}/qrcode/${stage}`;

// EventSource can't send custom headers, so the token travels in the URL
// itself - the server verifies it manually on this one route.
export const ngoEventsUrl = (ngoId) => `${API_URL}/api/ngos/${ngoId}/events?token=${encodeURIComponent(getToken())}`;
