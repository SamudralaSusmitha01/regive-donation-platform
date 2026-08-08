const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request(path, options = {}) {
  const { headers, ...rest } = options;
  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: { "Content-Type": "application/json", ...(headers || {}) }
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const adminLogin = (username, password) =>
  request("/api/admin/login", { method: "POST", body: JSON.stringify({ username, password }) });

export const fetchAdminDonations = (token) =>
  request("/api/admin/donations", { headers: { Authorization: `Bearer ${token}` } });

export const fetchAdminNgos = (token) =>
  request("/api/admin/ngos", { headers: { Authorization: `Bearer ${token}` } });

export const setNgoVerified = (token, ngoId, verified) =>
  request(`/api/admin/ngos/${ngoId}/verify`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ verified })
  });

export const deleteAdminNgo = (token, ngoId) =>
  request(`/api/admin/ngos/${ngoId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` }
  });

export const fetchAdminHealth = (token) =>
  request("/api/admin/health", { headers: { Authorization: `Bearer ${token}` } });

export const fetchAdminMetrics = (token) =>
  request("/api/admin/metrics", { headers: { Authorization: `Bearer ${token}` } });
export const fetchAnalyticsDashboard = (token) =>
  request("/api/analytics/dashboard", {
    headers: {
      Authorization: `Bearer ${token}`
    }
  });