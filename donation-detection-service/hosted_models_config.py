"""
Maps each donation category to a hosted model on Roboflow Universe.

These were verified by fetching each page directly (not just search
results) - see the notes on each one below. Still worth a final sanity
check yourself: open the URL, try a real photo on "Try This Model" first.

Replace api_key below with your own Roboflow API key: sign up at
https://roboflow.com, then find your key in Settings > API Keys (free tier
gives you a generous number of monthly inference calls, enough for a demo).
"""

ROBOFLOW_API_KEY = "bmz9hvwN6hucc98nEyMo"

# category -> Roboflow model_id
# One inference call per category per photo happens against these.
CATEGORY_MODELS = {
    "books": "book-4abtl/1",
    # https://universe.roboflow.com/zebra-learn/book-4abtl
    # 91.7% mAP@50, 88% precision, single class "book" - strong, verified

    "furniture": "object-detection-furniture/1",
    # https://universe.roboflow.com/fyp-jigzw/object-detection-furniture
    # 96.5% mAP@50, 6008 images, classes: chair, table, bed, sofa, plant pot, swivelchair
    # Strong - verified by fetching the page directly

    "electronics": "e-waste-detection-model/5",
    # https://universe.roboflow.com/trcproject/e-waste-detection-model
    # 95.0% mAP@50, 1690 images. NOTE: verified version is /5, not /1.
    # Classes: keyboard, battery, cable, computer mouse, HDD, smart phone,
    # router, remote control, RAM, USB flash drive, etc.

    "utensils": "utensils-wp5hm/8",
    # https://universe.roboflow.com/utensils/utensils-wp5hm
    # 4705 images. NOTE: verified version is /8, not /1.
    # 22 classes: cup, bowl, spoon, tray, pan, kitchen knife, ladle, peeler,
    # saucepan, tongs, whisk, wooden spoon, etc.

    "food": "groceries-6pfog/6",
    # https://universe.roboflow.com/samrat-sahoo/groceries-6pfog
    # SWAPPED from an earlier candidate that turned out to be fast-food-chain
    # specific (Burger King/McDonald's/KFC items) and weak (45% mAP) - not
    # useful for donations. This one is a large (83,699 image) packaged
    # groceries dataset: canned food, milk, snacks, dried fruit, etc.
    # CAVEAT: class names are ugly SKU-style like "108_canned_food" -
    # app_hosted.py strips the leading number automatically, but the
    # underlying category names are still generic (e.g. "canned food"
    # rather than a specific product name) - donors can rename in the cart.

    "clothing": "fashion-zpgkm/2",
    # https://universe.roboflow.com/clothes-dgzac/fashion-zpgkm
    # WEAKEST of the six: 81.5% mAP@50 but only 51% precision, and just 53
    # training images. NOTE: verified version is /2, not /1.
    # Classes: dress, jacket, jeans, pants, shirt, shorts, skirt, sweater.
    # Test this one carefully with real photos - consider a small photo-based
    # fine-tune just for clothing if this underperforms in your demo.
}

