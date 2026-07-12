"""
Alternative to app.py: instead of a locally-trained YOLOv8 model, this
calls one hosted Roboflow model PER CATEGORY per photo, and combines the
results. No training needed - see hosted_models_config.py to review/edit
which model covers each category.

Same /detect and /health contract as app.py, so the frontend's
serverDetection.js works unchanged regardless of which one you run.

Run:
    pip install -r requirements.txt
    python app_hosted.py

Note: each photo triggers 6 API calls (one per category) against
Roboflow's free tier, which has a monthly call limit - fine for a demo,
not for real production traffic.
"""

import os
import re
import tempfile

from flask import Flask, request, jsonify
from flask_cors import CORS
from PIL import Image
from inference_sdk import InferenceHTTPClient

from hosted_models_config import ROBOFLOW_API_KEY, CATEGORY_MODELS

MIN_CONFIDENCE = 0.35

app = Flask(__name__)
CORS(app)

client = InferenceHTTPClient(api_url="https://serverless.roboflow.com", api_key=ROBOFLOW_API_KEY)


def clean_label(class_name):
    """Turns SKU-style names like '108_canned_food' into 'Canned food'."""
    name = re.sub(r"^\d+_", "", class_name)  # strip leading "108_" style prefixes
    name = name.replace("_", " ").replace("-", " ")
    return name.strip().capitalize()


@app.route("/health", methods=["GET"])
def health():
    configured = ROBOFLOW_API_KEY != "YOUR_ROBOFLOW_API_KEY"
    return jsonify({
        "status": "ok" if configured else "not_configured",
        "api_key_set": configured,
        "categories_configured": list(CATEGORY_MODELS.keys()),
        "detail": None if configured else "Set your real Roboflow API key in hosted_models_config.py"
    })


@app.route("/detect", methods=["POST"])
def detect():
    if ROBOFLOW_API_KEY == "YOUR_ROBOFLOW_API_KEY":
        return jsonify({"error": "Set your Roboflow API key in hosted_models_config.py first"}), 503

    if "image" not in request.files:
        return jsonify({"error": "Send an image as multipart form field 'image'"}), 400

    image_file = request.files["image"]
    try:
        img = Image.open(image_file.stream).convert("RGB")
    except Exception:
        return jsonify({"error": "Could not read image"}), 400

    # Roboflow's client wants a file path, so save the image to a temp file.
    with tempfile.NamedTemporaryFile(suffix=".jpg", delete=False) as tmp:
        img.save(tmp.name)
        tmp_path = tmp.name

    items = []
    errors = []

    try:
        for category, model_id in CATEGORY_MODELS.items():
            try:
                result = client.infer(tmp_path, model_id=model_id)
                predictions = result.get("predictions", [])

                # Group same-class detections within this category's model into one line
                grouped = {}
                for pred in predictions:
                    confidence = pred.get("confidence", 0)
                    if confidence < MIN_CONFIDENCE:
                        continue
                    class_name = pred.get("class", category)
                    if class_name not in grouped:
                        grouped[class_name] = {"quantity": 0, "confidence": 0}
                    grouped[class_name]["quantity"] += 1
                    grouped[class_name]["confidence"] = max(grouped[class_name]["confidence"], confidence)

                for class_name, data in grouped.items():
                    items.append({
                        "category": category,
                        "label": clean_label(class_name),
                        "quantity": data["quantity"],
                        "confidence": round(data["confidence"], 2)
                    })
            except Exception as e:
                # One model failing (e.g. rate limit, bad model_id) shouldn't
                # break detection for the other categories.
                errors.append(f"{category} ({model_id}): {str(e)}")
    finally:
        os.unlink(tmp_path)

    response = {"items": items}
    if errors:
        response["warnings"] = errors  # surfaced for debugging, not shown to the donor
    return jsonify(response)


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=True)
