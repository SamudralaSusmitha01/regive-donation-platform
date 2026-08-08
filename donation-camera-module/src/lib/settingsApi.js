const API = "http://localhost:4000/api/settings";

export async function fetchSettings(email) {
  const res = await fetch(`${API}/${email}`);

  if (!res.ok) {
    throw new Error("Failed to fetch settings");
  }

  return await res.json();
}

export async function saveSettings(settings) {
  const res = await fetch(API, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(settings),
  });

  if (!res.ok) {
    throw new Error("Failed to save settings");
  }

  return await res.json();
}