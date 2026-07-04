"""
BoneVision AI — Dataset Management Script
Handles: loading, cleaning, splitting, augmentation, cross-validation
"""
import os
import json
import shutil
import random
import numpy as np
from pathlib import Path
from typing import List, Tuple, Dict, Optional
from collections import Counter

FRACTURE_CLASSES = [
    "Normal Bone", "Transverse Fracture", "Oblique Fracture",
    "Spiral Fracture", "Comminuted Fracture", "Greenstick Fracture",
    "Stress Fracture", "Hairline Fracture", "Compression Fracture",
    "Avulsion Fracture", "Segmental Fracture", "Impacted Fracture",
    "Open (Compound) Fracture", "Closed (Simple) Fracture",
]

VALID_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.tiff', '.bmp', '.dcm'}


# ─── Dataset Loading ──────────────────────────────────────────────────────────

def load_dataset(data_dir: str) -> Tuple[List[str], List[int], List[str]]:
    """
    Load dataset from directory structure: data_dir/{class_name}/{image.ext}
    Returns: (image_paths, labels, class_names)
    """
    root = Path(data_dir)
    if not root.exists():
        raise FileNotFoundError(f"Dataset directory not found: {data_dir}")

    class_dirs = sorted([d for d in root.iterdir() if d.is_dir()])
    class_names = [d.name for d in class_dirs]
    class_to_idx = {c: i for i, c in enumerate(class_names)}

    image_paths, labels = [], []
    for cls_dir in class_dirs:
        cls_idx = class_to_idx[cls_dir.name]
        for f in cls_dir.iterdir():
            if f.suffix.lower() in VALID_EXTENSIONS:
                image_paths.append(str(f))
                labels.append(cls_idx)

    print(f"[Dataset] Loaded {len(image_paths)} images across {len(class_names)} classes")
    print(f"[Dataset] Class distribution: {Counter(labels)}")
    return image_paths, labels, class_names


# ─── Dataset Cleaning ─────────────────────────────────────────────────────────

def clean_dataset(image_paths: List[str], labels: List[int],
                  min_size_kb: float = 5.0,
                  max_size_mb: float = 50.0,
                  check_corrupt: bool = True) -> Tuple[List[str], List[int]]:
    """
    Remove invalid, corrupted, or out-of-range images.
    """
    import cv2
    clean_paths, clean_labels = [], []
    removed = {"corrupt": 0, "size": 0, "unreadable": 0}

    for path, label in zip(image_paths, labels):
        p = Path(path)
        if not p.exists():
            removed["unreadable"] += 1
            continue

        size_kb = p.stat().st_size / 1024
        if size_kb < min_size_kb or size_kb > max_size_mb * 1024:
            removed["size"] += 1
            continue

        if check_corrupt:
            img = cv2.imread(path)
            if img is None or img.size == 0:
                removed["corrupt"] += 1
                continue

        clean_paths.append(path)
        clean_labels.append(label)

    print(f"[Cleaning] Original: {len(image_paths)}, After cleaning: {len(clean_paths)}")
    print(f"[Cleaning] Removed: {removed}")
    return clean_paths, clean_labels


# ─── Dataset Splitting ────────────────────────────────────────────────────────

def split_dataset(image_paths: List[str], labels: List[int],
                  train_ratio: float = 0.7,
                  val_ratio: float = 0.15,
                  seed: int = 42,
                  stratified: bool = True) -> Dict:
    """
    Split dataset into train/validation/test sets.
    Supports stratified splitting.
    """
    from sklearn.model_selection import train_test_split

    assert abs(train_ratio + val_ratio - 0.85) < 1e-6 or train_ratio + val_ratio < 1.0

    if stratified:
        X_train, X_temp, y_train, y_temp = train_test_split(
            image_paths, labels,
            test_size=(1.0 - train_ratio),
            stratify=labels,
            random_state=seed,
        )
        relative_val = val_ratio / (1.0 - train_ratio)
        X_val, X_test, y_val, y_test = train_test_split(
            X_temp, y_temp,
            test_size=(1.0 - relative_val),
            stratify=y_temp,
            random_state=seed,
        )
    else:
        idx = list(range(len(image_paths)))
        random.seed(seed)
        random.shuffle(idx)
        n_train = int(len(idx) * train_ratio)
        n_val = int(len(idx) * val_ratio)
        X_train = [image_paths[i] for i in idx[:n_train]]
        y_train = [labels[i] for i in idx[:n_train]]
        X_val = [image_paths[i] for i in idx[n_train:n_train + n_val]]
        y_val = [labels[i] for i in idx[n_train:n_train + n_val]]
        X_test = [image_paths[i] for i in idx[n_train + n_val:]]
        y_test = [labels[i] for i in idx[n_train + n_val:]]

    print(f"[Split] Train: {len(X_train)}, Val: {len(X_val)}, Test: {len(X_test)}")
    return {
        "train": (X_train, y_train),
        "val": (X_val, y_val),
        "test": (X_test, y_test),
    }


# ─── Cross Validation ─────────────────────────────────────────────────────────

def k_fold_cross_validation(model_factory, X: np.ndarray, y: np.ndarray,
                             k: int = 5, seed: int = 42) -> Dict:
    """
    Run k-fold cross validation for ML models.
    model_factory: callable that returns a new model instance.
    """
    from sklearn.model_selection import StratifiedKFold
    from sklearn.metrics import accuracy_score, f1_score

    skf = StratifiedKFold(n_splits=k, shuffle=True, random_state=seed)
    fold_results = []

    for fold, (train_idx, val_idx) in enumerate(skf.split(X, y), 1):
        X_train, X_val = X[train_idx], X[val_idx]
        y_train, y_val = y[train_idx], y[val_idx]

        model = model_factory()
        model.fit(X_train, y_train)
        y_pred = model.predict(X_val)

        acc = accuracy_score(y_val, y_pred)
        f1 = f1_score(y_val, y_pred, average="weighted", zero_division=0)
        fold_results.append({"fold": fold, "accuracy": acc, "f1": f1})
        print(f"  Fold {fold}: acc={acc:.4f}, f1={f1:.4f}")

    accs = [r["accuracy"] for r in fold_results]
    f1s = [r["f1"] for r in fold_results]

    summary = {
        "folds": fold_results,
        "mean_accuracy": float(np.mean(accs)),
        "std_accuracy": float(np.std(accs)),
        "mean_f1": float(np.mean(f1s)),
        "std_f1": float(np.std(f1s)),
    }
    print(f"\n[CV] Mean Acc: {summary['mean_accuracy']:.4f} ± {summary['std_accuracy']:.4f}")
    print(f"[CV] Mean F1:  {summary['mean_f1']:.4f} ± {summary['std_f1']:.4f}")
    return summary


# ─── Augmentation Scripts ─────────────────────────────────────────────────────

def augment_dataset(source_dir: str, output_dir: str,
                    augmentations_per_image: int = 5):
    """
    Augment existing dataset to increase size.
    Saves augmented images to output_dir.
    """
    import cv2
    try:
        import albumentations as A
        aug = A.Compose([
            A.RandomRotate90(p=0.5),
            A.HorizontalFlip(p=0.5),
            A.ShiftScaleRotate(shift_limit=0.1, scale_limit=0.2, rotate_limit=25, p=0.7),
            A.RandomBrightnessContrast(0.2, 0.2, p=0.5),
            A.GaussNoise(p=0.3),
            A.CLAHE(p=0.3),
            A.ElasticTransform(p=0.2),
        ])
    except ImportError:
        print("[Warning] albumentations not installed. Using basic augmentation.")
        aug = None

    root = Path(source_dir)
    out_root = Path(output_dir)

    total = 0
    for cls_dir in root.iterdir():
        if not cls_dir.is_dir(): continue
        out_cls = out_root / cls_dir.name
        out_cls.mkdir(parents=True, exist_ok=True)

        for img_path in cls_dir.iterdir():
            if img_path.suffix.lower() not in VALID_EXTENSIONS: continue

            img = cv2.imread(str(img_path))
            if img is None: continue

            # Copy original
            shutil.copy(str(img_path), str(out_cls / img_path.name))

            # Augment
            for i in range(augmentations_per_image):
                if aug:
                    aug_img = aug(image=img)["image"]
                else:
                    # Basic: flip + rotate
                    aug_img = cv2.flip(img, 1) if i % 2 == 0 else cv2.rotate(img, cv2.ROTATE_90_CLOCKWISE)

                out_name = f"{img_path.stem}_aug{i}{img_path.suffix}"
                cv2.imwrite(str(out_cls / out_name), aug_img)
                total += 1

    print(f"[Augmentation] Generated {total} augmented images in {output_dir}")


# ─── Dataset Statistics ───────────────────────────────────────────────────────

def dataset_stats(data_dir: str) -> Dict:
    """Print and return dataset statistics."""
    import cv2
    root = Path(data_dir)
    if not root.exists():
        return {"error": f"Directory not found: {data_dir}"}

    stats = {"classes": {}, "total": 0}
    for cls_dir in sorted(root.iterdir()):
        if not cls_dir.is_dir(): continue
        imgs = [f for f in cls_dir.iterdir() if f.suffix.lower() in VALID_EXTENSIONS]
        sizes = []
        for f in imgs[:10]:  # sample first 10
            img = cv2.imread(str(f))
            if img is not None:
                sizes.append(img.shape[:2])

        stats["classes"][cls_dir.name] = {
            "count": len(imgs),
            "sample_shapes": sizes[:3],
        }
        stats["total"] += len(imgs)

    print(f"\n{'='*50}")
    print(f"Dataset: {data_dir}")
    print(f"{'='*50}")
    print(f"Total images: {stats['total']}")
    for cls, info in stats["classes"].items():
        print(f"  {cls:<35}: {info['count']:>5}")
    return stats


# ─── Create Sample Dataset Structure ─────────────────────────────────────────

def create_sample_structure(output_dir: str = "dataset"):
    """
    Create the expected directory structure with placeholder README files.
    For demonstration — replace with real X-ray images.
    """
    root = Path(output_dir)
    for cls in FRACTURE_CLASSES:
        cls_dir = root / cls
        cls_dir.mkdir(parents=True, exist_ok=True)
        readme = cls_dir / "README.txt"
        readme.write_text(
            f"Place X-ray images for class '{cls}' in this directory.\n"
            f"Supported formats: JPEG, PNG, TIFF, BMP\n"
            f"Minimum: 100 images per class recommended for training.\n"
        )

    print(f"[Dataset] Sample structure created at: {output_dir}/")
    print(f"[Dataset] Place your X-ray images in the appropriate class folders.")


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="BoneVision AI Dataset Management")
    parser.add_argument("command", choices=["stats", "split", "augment", "create-structure"])
    parser.add_argument("--data-dir", default="dataset/")
    parser.add_argument("--output-dir", default="dataset_augmented/")
    parser.add_argument("--aug-count", type=int, default=5)
    args = parser.parse_args()

    if args.command == "stats":
        dataset_stats(args.data_dir)
    elif args.command == "split":
        paths, labels, classes = load_dataset(args.data_dir)
        splits = split_dataset(paths, labels)
        print(json.dumps({k: len(v[0]) for k, v in splits.items()}, indent=2))
    elif args.command == "augment":
        augment_dataset(args.data_dir, args.output_dir, args.aug_count)
    elif args.command == "create-structure":
        create_sample_structure(args.data_dir)
