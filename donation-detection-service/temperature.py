"""
Temperature classifier for clothing.

This is the first version.
Later we can replace it with a trained ML model without changing app.py.
"""

# Categories requiring warm storage
HOT_ITEMS = {
    "jacket",
    "coat",
    "hoodie",
    "sweater",
    "blanket",
    "shawl",
    "wool",
    "thermal",
    "gloves",
    "scarf"
}

# Categories requiring cool storage
COLD_ITEMS = {
    "tshirt",
    "shirt",
    "jeans",
    "pants",
    "shorts",
    "dress",
    "skirt",
    "cap"
}


def predict_temperature(label):
    """
    Returns:
        hot
        cold
        normal
    """

    label = label.lower()

    if label in HOT_ITEMS:
        return "hot"

    if label in COLD_ITEMS:
        return "cold"

    return "normal"