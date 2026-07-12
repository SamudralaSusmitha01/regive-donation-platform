const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const listNgos = () => request("/api/ngos");

export const registerNgo = (ngo) =>
  request("/api/ngos", { method: "POST", body: JSON.stringify(ngo) });

export const listDemands = (ngoId) => request(`/api/demands/ngo/${ngoId}`);

export const createDemand = (demand) =>
  request("/api/demands", { method: "POST", body: JSON.stringify(demand) });

export const updateDemand = (id, patch) =>
  request(`/api/demands/${id}`, { method: "PATCH", body: JSON.stringify(patch) });

export const deleteDemand = (id) =>
  request(`/api/demands/${id}`, { method: "DELETE" });

export const listNgoMatches = (ngoId) => request(`/api/ngos/${ngoId}/matches`);

export const updateSubmissionStatus = (submissionId, status) =>
  request(`/api/submissions/${submissionId}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status })
  });
