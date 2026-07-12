# Donation camera capture module

Module 1 (Weeks 1-2) starting point: a browser-based camera capture component
built on the MediaDevices API, working on both mobile and desktop.

## What's included

- `src/components/CameraCapture.jsx` - the reusable capture component
- `src/App.jsx` - a minimal demo screen wiring it into a "capture → review" flow
- Multi-shot capture (donor can snap several items before finishing)
- Front/back camera toggle (mobile) and camera picker (desktop, multiple webcams)
- Permission / no-camera / insecure-context error states with retry
- Thumbnail strip with per-photo remove
- Full-resolution JPEG capture (dataURL + Blob, ready to POST to a backend)

## Run it

```bash
npm install
npm run dev
```

Open the printed local URL in your browser (Chrome/Edge/Firefox/Safari all work).

## Testing on your phone

`getUserMedia` requires a **secure context** — HTTPS, or `localhost`. Two easy
options to test on a real phone over your LAN:

**Option A - ngrok / cloudflared tunnel** (simplest)
```bash
npm run dev -- --host
# in another terminal:
npx ngrok http 5173
```
Open the `https://...ngrok...` URL on your phone.

**Option B - vite with a local cert**
```bash
npm install -D @vitejs/plugin-basic-ssl
```
then add `basicSsl()` to the plugins array in `vite.config.js` and visit
`https://<your-computer-LAN-IP>:5173` from your phone (same Wi-Fi network).

## Where this plugs into the rest of the platform

`onDone(photos)` in `App.jsx` is the handoff point: each `photos[i].blob` is
what gets POSTed to the inference endpoint (or run through a client-side
model) in the next part of Module 1 — object detection and the editable item
cart. The component itself doesn't know or care what happens after capture,
so it can be dropped into the real donor app unchanged.

## Notes / next steps

- Swap the inline styles in `App.jsx` for your real design system once the
  donor app shell exists.
- Consider adding client-side compression (e.g. resize to a max dimension)
  before upload if you expect large phone camera resolutions.
- `facingMode` is a hint, not a guarantee — some desktop browsers/webcams
  ignore it, which is why the device picker is also included for desktop.
