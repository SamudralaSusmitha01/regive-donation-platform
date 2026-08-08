import { useEffect, useRef, useState, useCallback } from "react";
import "./CameraCapture.css";

/**
 * CameraCapture
 *
 * Browser-based camera capture module (Weeks 1-2, Module 1).
 * Uses the MediaDevices API (getUserMedia) for real-time capture on
 * both mobile (front/back facingMode) and desktop (multiple webcams
 * via enumerateDevices).
 *
 * Props:
 *  - onDone(images):  called when the donor finishes capturing.
 *      images = [{ id, dataUrl, blob, width, height, capturedAt }]
 *  - onCancel():       called if the donor backs out.
 *  - maxPhotos:        optional cap on number of photos (default 10).
 */
export default function CameraCapture({ onDone, onCancel, maxPhotos = 10 }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);

  const [status, setStatus] = useState("idle"); // idle | requesting | ready | error
  const [errorMessage, setErrorMessage] = useState("");
  const [facingMode, setFacingMode] = useState("environment"); // mobile default: back camera
  const [devices, setDevices] = useState([]);
  const [activeDeviceId, setActiveDeviceId] = useState(null);
  const [photos, setPhotos] = useState([]);
  const [isCapturing, setIsCapturing] = useState(false);

  const isSecureContext =
    typeof window !== "undefined" &&
    (window.isSecureContext || window.location.hostname === "localhost");

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startStream = useCallback(
    async (constraintsOverride) => {
      if (!isSecureContext) {
        setStatus("error");
        setErrorMessage(
          "Camera access requires HTTPS (or localhost). Serve this app over a secure connection to use the camera."
        );
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("error");
        setErrorMessage("This browser doesn't support camera capture (getUserMedia unavailable).");
        return;
      }

      setStatus("requesting");
      setErrorMessage("");
      stopStream();

      const videoConstraints = constraintsOverride || {
        facingMode: { ideal: facingMode },
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      };

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus("ready");

        // Populate device list once permission is granted (labels are only
        // available after a permission grant).
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = allDevices.filter((d) => d.kind === "videoinput");
        setDevices(videoInputs);

        const currentTrack = stream.getVideoTracks()[0];
        const settings = currentTrack?.getSettings?.() || {};
        if (settings.deviceId) setActiveDeviceId(settings.deviceId);
      } catch (err) {
        setStatus("error");
        if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
          setErrorMessage("Camera permission was denied. Enable camera access in your browser settings and try again.");
        } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
          setErrorMessage("No camera was found on this device.");
        } else if (err.name === "NotReadableError") {
          setErrorMessage("The camera is already in use by another app.");
        } else {
          setErrorMessage(`Couldn't start the camera (${err.message || err.name}).`);
        }
      }
    },
    [facingMode, isSecureContext, stopStream]
  );

  useEffect(() => {
    startStream();
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => stopStream, [stopStream]);

  const handleFlipCamera = () => {
    const next = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    startStream({ facingMode: { ideal: next }, width: { ideal: 1920 }, height: { ideal: 1080 } });
  };

  const handleSelectDevice = (deviceId) => {
    setActiveDeviceId(deviceId);
    startStream({ deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } });
  };

  const handleCapture = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || status !== "ready") return;

    setIsCapturing(true);

    const width = video.videoWidth;
    const height = video.videoHeight;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        const photo = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          dataUrl,
          blob,
          width,
          height,
          capturedAt: new Date().toISOString()
        };
        setPhotos((prev) => [...prev, photo]);
        setIsCapturing(false);
      },
      "image/jpeg",
      0.85
    );
  };
  const handleUpload = (e) => {
  const files = Array.from(e.target.files || []);

  files.forEach((file) => {
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();

    reader.onload = (event) => {
      const img = new Image();

      img.onload = () => {
        const photo = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          dataUrl: event.target.result,
          blob: file,
          width: img.width,
          height: img.height,
          capturedAt: new Date().toISOString()
        };

        setPhotos((prev) => {
          if (prev.length >= maxPhotos) return prev;
          return [...prev, photo];
        });
      };

      img.src = event.target.result;
    };

    reader.readAsDataURL(file);
  });

  e.target.value = "";
};
  const handleRemovePhoto = (id) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleFinish = () => {
    stopStream();
    onDone?.(photos);
  };

  const handleRetryPermissions = () => startStream();

  const atLimit = photos.length >= maxPhotos;

  return (
    <div className="camera-capture">
      <div className="camera-capture__viewport">
        <video
          ref={videoRef}
          className="camera-capture__video"
          autoPlay
          playsInline
          muted
          style={{ display: status === "ready" ? "block" : "none" }}
        />
        <canvas ref={canvasRef} style={{ display: "none" }} />

        {status !== "ready" && (
          <div className="camera-capture__status">
            <div>
              {status === "requesting" && "Requesting camera access…"}
              {status === "idle" && "Starting camera…"}
              {status === "error" && (
                <>
                  <div>{errorMessage}</div>
                  <button className="camera-capture__side-btn camera-capture__side-btn--primary" onClick={handleRetryPermissions}>
                    Try again
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {status === "ready" && (
          <>
            <div className="camera-capture__top-bar">
              <button className="camera-capture__icon-btn" onClick={onCancel} aria-label="Cancel">
                ✕
              </button>
              <span className="camera-capture__count">
                {photos.length} / {maxPhotos} photos
              </span>
              <button className="camera-capture__icon-btn" onClick={handleFlipCamera} aria-label="Flip camera">
                ⟳
              </button>
            </div>

            {devices.length > 1 && (
              <select
                className="camera-capture__device-select"
                value={activeDeviceId || ""}
                onChange={(e) => handleSelectDevice(e.target.value)}
              >
                {devices.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${i + 1}`}
                  </option>
                ))}
              </select>
            )}
          </>
        )}
      </div>

      {photos.length > 0 && (
        <div className="camera-capture__strip">
          {photos.map((p) => (
            <div key={p.id} className="camera-capture__thumb">
              <img src={p.dataUrl} alt="Captured item" />
              <button className="camera-capture__thumb-remove" onClick={() => handleRemovePhoto(p.id)} aria-label="Remove photo">
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
      <input
    ref={fileInputRef}
    type="file"
    accept="image/*"
    multiple
    style={{ display: "none" }}
    onChange={handleUpload}
/>
      <div className="camera-capture__controls">
        <button
    className="camera-capture__side-btn camera-capture__side-btn--ghost"
    onClick={() => fileInputRef.current.click()}
>
    Upload
</button>
        <button className="camera-capture__side-btn camera-capture__side-btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button
          className="camera-capture__shutter"
          onClick={handleCapture}
          disabled={status !== "ready" || isCapturing || atLimit}
          aria-label="Capture photo"
        />
        <button
          className="camera-capture__side-btn camera-capture__side-btn--primary"
          onClick={handleFinish}
          disabled={photos.length === 0}
        >
          Done
        </button>
      </div>
    </div>
  );
}
