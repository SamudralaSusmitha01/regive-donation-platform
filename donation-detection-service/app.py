"""
Inference server for your custom-trained YOLOv8 Nano model.

Once you've trained a model (see ../yolov8-training/README.md), drop the
resulting `best.pt` into `models/best.pt` and run this server.

Run:
    pip install -r requirements.txt
    python app.py

POST:
    http://localhost:8000/detect
"""

import os
from collections import defaultdict

from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
from ultralytics import YOLO
from temperature import predict_temperature
MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "best.pt")
MIN_CONFIDENCE = 0.1

app = Flask(__name__)
CORS(app)

model = None
model_load_error = None

try:
    if os.path.exists(MODEL_PATH):
        model = YOLO(MODEL_PATH)
        print("Loaded model:", MODEL_PATH)
        print("Classes:", model.names)
        print("✅ YOLO model loaded successfully.")
    else:
        model_load_error = f"No model found at {MODEL_PATH}"
        print(model_load_error)
except Exception as e:
    model_load_error = str(e)
    print(model_load_error)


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
        return jsonify({
            "error": model_load_error or "Model not loaded"
        }), 503

    if "image" not in request.files:
        return jsonify({
            "error": "Image not found. Send multipart field named 'image'."
        }), 400

    image_file = request.files["image"]

    try:
        img = Image.open(image_file.stream).convert("RGB")
    except Exception:
        return jsonify({
            "error": "Invalid image."
        }), 400

    print(f"[DEBUG] Image Size : {img.size}")

    results = model.predict(
    img,
    conf=0.1,      # temporarily reduce confidence
    verbose=True,  # show YOLO output
    save=False
)

    result = results[0]

    grouped = defaultdict(lambda: {
        "quantity": 0,
        "confidence": 0.0
    })

    detections = []

    print("------ DETECTIONS ------")

    for box in result.boxes:

        class_id = int(box.cls[0])
        class_name = model.names[class_id]
        confidence = float(box.conf[0])
        temperature = predict_temperature(class_name)
        print(class_name, confidence, temperature)

        x1, y1, x2, y2 = map(int, box.xyxy[0].tolist())

        detections.append({
    "label": class_name.capitalize(),
    "category": class_name,
    "confidence": round(confidence,2),
    "temperature": temperature,
    "box":{
        "x1": round(x1),
        "y1": round(y1),
        "x2": round(x2),
        "y2": round(y2)
    }
})

        grouped[class_name]["quantity"] += 1
        grouped[class_name]["confidence"] = max(
            grouped[class_name]["confidence"],
            confidence
        )

    items = []

    for class_name, data in grouped.items():

        items.append({
    "category": class_name,
    "label": class_name.capitalize(),
    "quantity": data["quantity"],
    "confidence": round(data["confidence"],2),
    "temperature": predict_temperature(class_name)
})

    print("------------------------")
    print(items)

    return jsonify({
        "items": items,
        "detections": detections
    })


if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=8000,
        debug=True
    )