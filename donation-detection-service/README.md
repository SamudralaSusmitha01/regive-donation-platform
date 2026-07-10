# Detection service (custom-trained YOLOv8)

A small Python server that loads your custom-trained YOLOv8 model and
serves detections over HTTP, for the frontend to call once training is done.

## Two ways to run this service

### Option A: your own locally-trained model (`app.py`)
See the sections below - train via Colab, drop `best.pt` into `models/`, run `python app.py`.

### Option B: hosted Roboflow models, no training needed (`app_hosted.py`)

Instead of training anything, this calls a separate pretrained, hosted
model per category (one API call per category per photo) and combines
the results. Faster to set up, but relies on public models you didn't
train yourself, and needs internet + a free Roboflow API key at runtime.

1. Get a free API key: sign up at https://roboflow.com, then
   Settings > API Keys
2. Open `hosted_models_config.py` and:
   - Paste your API key in place of `YOUR_ROBOFLOW_API_KEY`
   - **Verify each model_id** by opening the URL in each comment, clicking
     "Deploy Model", and confirming the exact `project-slug/version` shown
     there matches what's in the config (I found these via search, but
     version numbers can drift - always confirm on the actual page)
   - Test each one with "Try This Model" on its page first, using a real
     photo of that category, before trusting it in your app
3. ```bash
   pip install -r requirements.txt
   python app_hosted.py
   ```
4. Check `http://localhost:8000/health` - should show `"status": "ok"` and
   list all 6 categories once your API key is set correctly

**Being honest about this approach for your report/guide:** these are
public models trained by other people, not something you trained
yourself. If asked directly, describe it accurately as "using existing
pretrained models via Roboflow's hosted inference API" rather than
implying you trained them.

---

## Locally-trained model setup (Option A)

```bash
pip install -r requirements.txt
```

## Add your trained model

After following `../yolov8-training/README.md`, you'll have a `best.pt`
file. Copy it here:
```
donation-detection-service/models/best.pt
```

## Run

```bash
python app.py
```

Runs on **http://localhost:8000**.

## Check it's working

```bash
curl http://localhost:8000/health
```

Before you add a model, you'll see:
```json
{"status": "no_model", "model_loaded": false, "detail": "No model found at ..."}
```

Once `best.pt` is in place and you restart the server, you should see:
```json
{"status": "ok", "model_loaded": true, "detail": null}
```

## Test detection directly

```bash
curl -X POST http://localhost:8000/detect -F "image=@/path/to/a/test/photo.jpg"
```

Returns:
```json
{
  "items": [
    { "category": "clothing", "label": "Clothing", "quantity": 2, "confidence": 0.81 }
  ]
}
```

**Note:** `category` comes directly from whatever class names you used
when labeling in Roboflow — make sure those match your app's categories
(`clothing`, `food`, `books`, `electronics`, `furniture`, `utensils`)
exactly, or the matching engine won't recognize them.

## Plugging this into the frontend

In `donation-camera-module/src/lib/`, there's a new `serverDetection.js`
that calls this service instead of the in-browser COCO-SSD model. To
switch to it:

1. Make sure this server is running (`python app.py`)
2. In `donation-camera-module/src/App.jsx`, change:
   ```js
   import { runDetection, preloadModel } from "./lib/realDetection.js";
   ```
   to:
   ```js
   import { runDetection } from "./lib/serverDetection.js";
   ```
   (and remove the `preloadModel()` call/effect, since there's no
   in-browser model to warm up anymore)
3. Restart the frontend dev server

That's the only change needed — everything downstream (the cart, matching
engine, etc.) already expects this exact shape.
