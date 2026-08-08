import { useEffect, useRef } from "react";
import "./DetectionPreview.css";

export default function DetectionPreview({
  photo,
  detections,
  items,
  onContinue
}) {
  const imageRef = useRef(null);
  const canvasRef = useRef(null);

  useEffect(() => {
    const img = imageRef.current;
    const canvas = canvasRef.current;

    if (!img || !canvas) return;

    const draw = () => {
      canvas.width = img.clientWidth;
      canvas.height = img.clientHeight;

      const scaleX = img.clientWidth / img.naturalWidth;
      const scaleY = img.clientHeight / img.naturalHeight;

      const ctx = canvas.getContext("2d");

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.lineWidth = 3;
      ctx.font = "16px Arial";

      detections.forEach((det) => {
        const x = det.box.x1 * scaleX;
        const y = det.box.y1 * scaleY;
        const w = (det.box.x2 - det.box.x1) * scaleX;
        const h = (det.box.y2 - det.box.y1) * scaleY;

        ctx.strokeStyle = "#22c55e";
        ctx.strokeRect(x, y, w, h);

        const text =
          det.label +
          " " +
          Math.round(det.confidence * 100) +
          "%";

        const tw = ctx.measureText(text).width + 16;

        ctx.fillStyle = "#22c55e";
        ctx.fillRect(x, y - 28, tw, 28);

        ctx.fillStyle = "white";
        ctx.fillText(text, x + 8, y - 8);
      });
    };

    if (img.complete) draw();
    else img.onload = draw;
  }, [detections]);

  return (
    <div className="preview-page">

      <h2>AI Detection Result</h2>

      <div className="preview-image">

        <img
          ref={imageRef}
          src={photo.dataUrl}
          alt=""
        />

        <canvas ref={canvasRef} />

      </div>

      <div className="preview-summary">

        <h3>Detected Items</h3>

        {items.map((item) => (
          <div key={item.id} className="preview-row">

            <span>{item.label}</span>

            <span>
              {Math.round(item.confidence * 100)}%
            </span>

          </div>
        ))}

      </div>

      <button
        className="preview-btn"
        onClick={onContinue}
      >
        Continue
      </button>

    </div>
  );
}