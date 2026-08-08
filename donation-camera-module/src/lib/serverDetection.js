// Calls your custom-trained YOLOv8 model, served by donation-detection-service.
// Same input/output shape as realDetection.js and mockDetection.js, so
// swapping between them is a one-line import change in App.jsx.

const DETECTION_SERVICE_URL = import.meta.env.VITE_DETECTION_SERVICE_URL || "http://localhost:8000";
export function preloadModel() {
  return Promise.resolve();
}
function dataUrlToBlob(dataUrl) {
  const [header, base64] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function detectItemsInPhoto(photo) {
  const blob = dataUrlToBlob(photo.dataUrl);

  const formData = new FormData();
  formData.append("image", blob, "photo.jpg");
  console.log("Sending image to:", `${DETECTION_SERVICE_URL}/detect`);
  const res = await fetch(`${DETECTION_SERVICE_URL}/detect`, {
    method: "POST",
    body: formData
  });
  console.log("Response:", res.status);

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Detection request failed (${res.status})`);
  }

  const data = await res.json();
  console.log("Detection API Response:", data);
  return {
    photo,
    detections: data.detections || [],
    items: data.items.map((item, i) => ({
      id: `${photo.id}-det-${i}`,
      sourcePhotoId: photo.id,
      sourceThumbnail: photo.dataUrl,
      category: item.category,
      label: item.label,
      quantity: item.quantity,
      confidence: item.confidence
    }))
  };
}

/**
 * Runs detection across all captured photos using your custom-trained
 * YOLOv8 model server. Same shape as mockDetection/realDetection's runDetection.
 */
export async function runDetection(photos) {
  return Promise.all(photos.map(detectItemsInPhoto));
}
