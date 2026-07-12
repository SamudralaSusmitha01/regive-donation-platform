# Training your own YOLOv8 Nano model — full guide

This trains a single custom model covering all 6 donation categories,
using 6 existing public datasets (one per category) merged together -
no manual photography or labeling required.

## The 6 datasets being used

| Category | Roboflow project | Notes |
|---|---|---|
| Books | zebra-learn/book-4abtl (v1) | 91.7% mAP@50, strong |
| Furniture | fyp-jigzw/object-detection-furniture (v1) | 96.5% mAP@50, 6008 images |
| Electronics | trcproject/e-waste-detection-model (v5) | 95.0% mAP@50 |
| Utensils | utensils/utensils-wp5hm (v8) | 4705 images |
| Food | samrat-sahoo/groceries-6pfog (v6) | Large packaged-groceries dataset |
| Clothing | clothes-dgzac/fashion-zpgkm (v2) | **Weakest** - only 53 training images, 81.5% mAP but 51% precision |

**Verify each of these yourself before training** - open each project's
page on Roboflow Universe, check the version number matches, and try a
real test photo on "Try This Model" first. The clothing one especially
is worth a close look; if it performs badly, search Roboflow Universe for
an alternative (I also found `master-2023/clothes_detector` as a backup).

## Step 1: Get a Roboflow account

Sign up free at https://roboflow.com - no credit card needed for this.
This gives you an API key (Settings > API Keys > Private API Key) needed
to download the datasets in Colab.

## Step 2: Train on Google Colab (free GPU)

1. Go to **https://colab.research.google.com**
2. New notebook → Runtime → Change runtime type → **T4 GPU** → Save
3. Upload `train_yolov8_colab.ipynb` (File > Upload notebook) - it's
   already set up with all 6 datasets
4. Also upload `merge_datasets.py` (folder icon on the left > upload)
5. In the dataset-download cell, replace `YOUR_API_KEY` with your real key
6. Run every cell top to bottom. Roughly:
   - Downloading 6 datasets: a few minutes
   - Merging them: seconds
   - Training 30 epochs: 15-40 minutes depending on total dataset size
7. Check the `mAP50` printed after training - this tells you how well it
   learned. Given these are 6 independently-sourced datasets of varying
   quality (especially the small clothing one), expect a real but
   imperfect result - that's normal and expected at this stage.
8. The last cell downloads `best.pt` to your computer.

## Step 3: Plug it into the app

See `../donation-detection-service/README.md`:
1. Drop `best.pt` into `donation-detection-service/models/best.pt`
2. `pip install -r requirements.txt`
3. `python app.py` (NOT `app_hosted.py` - that was the hosted-API
   alternative we decided against, kept only for reference)
4. Confirm `http://localhost:8000/health` shows `"model_loaded": true`

## Step 4: Switch the frontend to use it

In `donation-camera-module/src/App.jsx`, change:
```js
import { runDetection, preloadModel } from "./lib/realDetection.js";
```
to:
```js
import { runDetection } from "./lib/serverDetection.js";
```
and delete the `useEffect(() => { preloadModel(); }, [])` block (no
in-browser model to warm up anymore). Restart the frontend dev server.

## If a category performs badly

Since each of the 6 source datasets came from a different, independent
source, don't be surprised if one category (most likely clothing, given
its small dataset) underperforms the others. Options if that happens:
- Swap in a different public dataset for just that category and retrain
- Add ~15-20 of your own photos for that one category into the merge
  (just add another entry to the `merge()` call pointing at a folder of
  your own labeled images in the same YOLO format)
- Note the limitation honestly in your project report - a mixed-quality
  result across categories is a legitimate, explainable outcome given
  the datasets used, not a mistake to hide
