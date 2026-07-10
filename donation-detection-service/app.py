"""
Inference server for your custom-trained YOLOv8 Nano model.

Once you've trained a model (see ../yolov8-training/README.md), drop the
resulting `best.pt` into `models/best.pt` and run this server. It exposes
a `/detect` endpoint that the frontend can call instead of the in-browser
COCO-SSD model.

Run:
    pip install -r requirements.txt
    python app.py

Then POST an image (multipart form field "image") to:
    http://localhost:8000/detect
"""

import os
from collections import defaultdict

from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
from ultralytics import YOLO

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "best.pt")
MIN_CONFIDENCE = 0.35

app = Flask(__name__)
CORS(app)

model = None
model_load_error = None

try:
    if os.path.exists(MODEL_PATH):
        model = YOLO(MODEL_PATH)
    else:
        model_load_error = f"No model found at {MODEL_PATH}. Train one first (see ../yolov8-training/README.md) and place best.pt there."
except Exception as e:
    model_load_error = str(e)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok" if model is not None else "no_model",
        "model_loaded": model is not None,
        "detail": model_load_error
    })


@app.route("/detect", methods=["POST"])
def detect():
    if model is None:
        return jsonify({"error": model_load_error or "Model not loaded"}), 503

    if "image" not in request.files:
        return jsonify({"error": "Send an image as multipart form field 'image'"}), 400

    image_file = request.files["image"]
    try:
        img = Image.open(image_file.stream).convert("RGB")
    except Exception:
        return jsonify({"error": "Could not read image"}), 400

    results = model.predict(img, conf=MIN_CONFIDENCE, verbose=False)
    result = results[0]

    # Group repeated detections of the same class into one line with a quantity,
    # same shape the frontend's realDetection.js / mockDetection.js already use.
    grouped = defaultdict(lambda: {"quantity": 0, "confidence": 0.0})
    for box in result.boxes:
        class_id = int(box.cls[0])
        class_name = model.names[class_id]
        confidence = float(box.conf[0])

        g = grouped[class_name]
        g["quantity"] += 1
        g["confidence"] = max(g["confidence"], confidence)

    items = [
        {
            "category": class_name,  # your custom classes should already match app categories
            "label": class_name.capitalize(),
            "quantity": data["quantity"],
            "confidence": round(data["confidence"], 2)
        }
        for class_name, data in grouped.items()
    ]

    return jsonify({"items": items})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
