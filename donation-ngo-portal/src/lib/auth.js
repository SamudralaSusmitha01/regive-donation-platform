const TOKEN_KEY = "regive_ngo_token";
const NGO_KEY = "regive_ngo_profile";

export function saveSession(ngo, token) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(NGO_KEY, JSON.stringify(ngo));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(NGO_KEY);
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredNgo() {
  const raw = localStorage.getItem(NGO_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
