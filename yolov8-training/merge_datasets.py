"""
Merges multiple already-labeled public datasets (downloaded from Roboflow
Universe) into one unified dataset matching your app's 6 categories.

Use this instead of manually photographing/labeling everything yourself:
find existing public datasets for each category on https://universe.roboflow.com,
download each with their YOLOv8 export snippet, then run this to combine
them into one dataset ready for training.

Usage (see the bottom of this file for a filled-in example):

    from merge_datasets import merge

    merge([
        {
            "path": "/content/Book-Detection-1",       # where roboflow downloaded it
            "class_map": {"book": "books", "Book": "books"}  # their class name -> our category
        },
        {
            "path": "/content/Clothes-Detection-3",
            "class_map": {"shirt": "clothing", "pants": "clothing", "jacket": "clothing"}
        },
        {
            # For datasets where EVERY class belongs to the same category
            # (e.g. a groceries dataset with 80 SKU-style classes that
            # should all just become "food"), skip listing them all -
            # use default_category instead:
            "path": "/content/Groceries-Dataset-6",
            "class_map": {},
            "default_category": "food"
        },
        # ... one entry per downloaded dataset
    ])

Any class in a source dataset NOT listed in its class_map, and with no
default_category set, is simply skipped (its boxes are dropped) - useful
if a dataset has extra classes you don't need.
"""

import os
import shutil
import yaml

TARGET_CLASSES = ["clothing", "food", "books", "electronics", "furniture", "utensils"]


def merge(datasets, output_dir="merged_dataset"):
    for split in ["train", "valid", "test"]:
        os.makedirs(f"{output_dir}/{split}/images", exist_ok=True)
        os.makedirs(f"{output_dir}/{split}/labels", exist_ok=True)

    total_images = 0

    for ds_idx, ds in enumerate(datasets):
        ds_path = ds["path"]
        class_map = ds["class_map"]
        default_category = ds.get("default_category")  # optional fallback for unlisted classes

        with open(f"{ds_path}/data.yaml") as f:
            ds_yaml = yaml.safe_load(f)
        ds_classes = ds_yaml["names"]

        for split in ["train", "valid", "test"]:
            img_dir = f"{ds_path}/{split}/images"
            lbl_dir = f"{ds_path}/{split}/labels"
            if not os.path.isdir(img_dir):
                continue

            for fname in os.listdir(img_dir):
                name, ext = os.path.splitext(fname)
                new_name = f"ds{ds_idx}_{name}"

                shutil.copy(f"{img_dir}/{fname}", f"{output_dir}/{split}/images/{new_name}{ext}")
                total_images += 1

                lbl_path = f"{lbl_dir}/{name}.txt"
                new_lbl_path = f"{output_dir}/{split}/labels/{new_name}.txt"
                new_lines = []

                if os.path.exists(lbl_path):
                    with open(lbl_path) as f:
                        lines = f.readlines()
                    for line in lines:
                        parts = line.strip().split()
                        if not parts:
                            continue
                        orig_class_id = int(parts[0])
                        orig_class_name = ds_classes[orig_class_id]
                        target_class_name = class_map.get(orig_class_name, default_category)
                        if target_class_name is None:
                            continue  # not a class we care about - drop this box
                        target_class_id = TARGET_CLASSES.index(target_class_name)
                        new_lines.append(" ".join([str(target_class_id)] + parts[1:]))

                with open(new_lbl_path, "w") as f:
                    f.write("\n".join(new_lines))

    data_yaml = {
        "train": os.path.abspath(f"{output_dir}/train/images"),
        "val": os.path.abspath(f"{output_dir}/valid/images"),
        "nc": len(TARGET_CLASSES),
        "names": TARGET_CLASSES
    }
    with open(f"{output_dir}/data.yaml", "w") as f:
        yaml.dump(data_yaml, f)

    print(f"Merged {total_images} images from {len(datasets)} dataset(s).")
    print(f"Combined dataset ready at: {output_dir}/data.yaml")


if __name__ == "__main__":
    # Example - replace with your actual downloaded dataset paths and class maps
    merge([
        {"path": "/content/Book-Detection-1", "class_map": {"book": "books"}},
        {"path": "/content/Clothes-Detection-3", "class_map": {"shirt": "clothing", "jacket": "clothing"}}
    ])

