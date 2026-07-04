"""
BoneVision AI — Complete ML Pipeline
Implements: preprocessing → feature extraction → 9 ML algorithms → evaluation → comparison
"""
import os, time, json, warnings
import numpy as np
import cv2
from pathlib import Path
from typing import Tuple, Dict, List, Any
warnings.filterwarnings("ignore")

# ─── FRACTURE CLASSES ────────────────────────────────────────────────────────
FRACTURE_CLASSES = [
    "Normal Bone",
    "Transverse Fracture",
    "Oblique Fracture",
    "Spiral Fracture",
    "Comminuted Fracture",
    "Greenstick Fracture",
    "Stress Fracture",
    "Hairline Fracture",
    "Compression Fracture",
    "Avulsion Fracture",
    "Segmental Fracture",
    "Impacted Fracture",
    "Open (Compound) Fracture",
    "Closed (Simple) Fracture",
]
N_CLASSES = len(FRACTURE_CLASSES)
IMG_SIZE = (224, 224)

# ─── 1. IMAGE PREPROCESSING ──────────────────────────────────────────────────

def preprocess_image(image: np.ndarray, show_steps: bool = False) -> Tuple[np.ndarray, Dict[str, np.ndarray]]:
    """
    Full preprocessing pipeline for X-ray images.
    Returns (processed_image, steps_dict)
    """
    steps = {}

    # Step 1: Grayscale
    if len(image.shape) == 3:
        gray = cv2.cvtColor(image, cv2.COLOR_RGB2GRAY)
    else:
        gray = image.copy()
    steps["01_grayscale"] = gray

    # Step 2: Resize
    resized = cv2.resize(gray, IMG_SIZE)
    steps["02_resized"] = resized

    # Step 3: Noise removal (Gaussian blur)
    denoised = cv2.GaussianBlur(resized, (3, 3), 0)
    steps["03_gaussian_blur"] = denoised

    # Step 4: Median filter (salt & pepper noise)
    median = cv2.medianBlur(resized, 3)
    steps["04_median_filter"] = median

    # Step 5: Histogram equalization
    hist_eq = cv2.equalizeHist(denoised)
    steps["05_hist_equalization"] = hist_eq

    # Step 6: CLAHE (Contrast Limited Adaptive Histogram Equalization)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    clahe_img = clahe.apply(denoised)
    steps["06_clahe"] = clahe_img

    # Step 7: Edge detection (Canny)
    edges = cv2.Canny(clahe_img, threshold1=50, threshold2=150)
    steps["07_edge_detection"] = edges

    # Step 8: Bone segmentation (Otsu thresholding)
    _, bone_mask = cv2.threshold(clahe_img, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    steps["08_bone_segmentation"] = bone_mask

    # Step 9: ROI extraction (morphological operations)
    kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (5, 5))
    roi = cv2.morphologyEx(bone_mask, cv2.MORPH_CLOSE, kernel)
    roi = cv2.morphologyEx(roi, cv2.MORPH_OPEN, kernel)
    steps["09_roi"] = roi

    # Step 10: Normalization (final output)
    normalized = clahe_img.astype(np.float32) / 255.0
    steps["10_normalized"] = (normalized * 255).astype(np.uint8)

    return normalized, steps


def batch_preprocess(image_paths: List[str]) -> np.ndarray:
    """Preprocess a list of images and return a feature-ready array."""
    processed = []
    for path in image_paths:
        img = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
        if img is None:
            img = np.zeros(IMG_SIZE, dtype=np.uint8)
        norm, _ = preprocess_image(img)
        processed.append(norm)
    return np.array(processed)


# ─── 2. FEATURE EXTRACTION ────────────────────────────────────────────────────

def extract_opencv_features(image_gray: np.ndarray) -> np.ndarray:
    """
    Extract hand-crafted features using OpenCV:
    - HOG-like gradient features
    - Statistical features (mean, std, skewness, kurtosis)
    - Texture features (GLCM-inspired)
    - Edge density
    """
    img = (image_gray * 255).astype(np.uint8) if image_gray.max() <= 1 else image_gray.astype(np.uint8)
    img_r = cv2.resize(img, IMG_SIZE)

    features = []

    # Statistical features per quadrant
    h, w = img_r.shape
    for ry, rx in [(0, 0), (0, 1), (1, 0), (1, 1)]:
        quad = img_r[ry*h//2:(ry+1)*h//2, rx*w//2:(rx+1)*w//2].astype(np.float32)
        features += [
            quad.mean(),
            quad.std(),
            float(np.mean((quad - quad.mean())**3)) / (quad.std()**3 + 1e-8),  # skewness
            float(np.mean((quad - quad.mean())**4)) / (quad.std()**4 + 1e-8),  # kurtosis
        ]

    # Gradient features (Sobel)
    sobelx = cv2.Sobel(img_r, cv2.CV_64F, 1, 0, ksize=3)
    sobely = cv2.Sobel(img_r, cv2.CV_64F, 0, 1, ksize=3)
    mag = np.sqrt(sobelx**2 + sobely**2)
    features += [mag.mean(), mag.std(), mag.max(), float(np.percentile(mag, 75))]

    # Edge density
    edges = cv2.Canny(img_r, 50, 150)
    features.append(float(np.sum(edges > 0)) / (h * w))

    # Histogram features (16 bins)
    hist = cv2.calcHist([img_r], [0], None, [16], [0, 256]).flatten()
    hist = hist / (hist.sum() + 1e-8)
    features += hist.tolist()

    # CLAHE features
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    enhanced = clahe.apply(img_r)
    features += [enhanced.mean(), enhanced.std()]

    # Laplacian variance (sharpness / fracture line indicator)
    lap = cv2.Laplacian(img_r, cv2.CV_64F)
    features.append(lap.var())

    return np.array(features, dtype=np.float32)


def extract_features_batch(images: np.ndarray) -> np.ndarray:
    """Extract features from batch of preprocessed images."""
    return np.array([extract_opencv_features(img) for img in images])


def get_deep_features(image_path: str) -> np.ndarray:
    """
    Extract deep features using a pretrained CNN backbone (ResNet50).
    Falls back to OpenCV features if torch not available or no GPU.
    """
    try:
        import torch
        import torchvision.transforms as T
        from torchvision.models import resnet50, ResNet50_Weights
        from PIL import Image

        transform = T.Compose([
            T.Resize(256), T.CenterCrop(224),
            T.ToTensor(),
            T.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])

        model = resnet50(weights=ResNet50_Weights.DEFAULT)
        model.fc = torch.nn.Identity()  # Remove classifier head
        model.eval()

        img_pil = Image.open(image_path).convert("RGB")
        tensor = transform(img_pil).unsqueeze(0)

        with torch.no_grad():
            feat = model(tensor).squeeze().numpy()
        return feat  # 2048-dim vector

    except Exception as e:
        print(f"[ML] Deep feature extraction failed: {e}. Using OpenCV features.")
        img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
        if img is None:
            img = np.zeros(IMG_SIZE, dtype=np.uint8)
        norm, _ = preprocess_image(img)
        return extract_opencv_features(norm)


# ─── 3. SYNTHETIC DATASET GENERATION (for demo when no real data) ─────────────

def generate_synthetic_dataset(n_samples: int = 500, n_classes: int = N_CLASSES, n_features: int = 42):
    """
    Generate a synthetic dataset for ML model training and evaluation.
    In production, replace with real X-ray feature extraction.
    """
    np.random.seed(42)
    X_parts = []
    y_parts = []

    samples_per_class = n_samples // n_classes
    for cls_idx in range(n_classes):
        # Each class has a different distribution to simulate real separability
        center = np.random.randn(n_features) * 0.5
        std = 0.3 + (cls_idx % 3) * 0.2
        X_cls = center + np.random.randn(samples_per_class, n_features) * std
        y_cls = np.full(samples_per_class, cls_idx)
        X_parts.append(X_cls)
        y_parts.append(y_cls)

    X = np.vstack(X_parts).astype(np.float32)
    y = np.concatenate(y_parts).astype(int)

    # Shuffle
    idx = np.random.permutation(len(X))
    return X[idx], y[idx]


# ─── 4. ML ALGORITHMS ─────────────────────────────────────────────────────────

class MLPipeline:
    """
    Complete ML pipeline implementing 9 algorithms with evaluation.
    """
    def __init__(self):
        self.models = {}
        self.results = {}
        self.scaler = None
        self.label_encoder = None

    def _get_models(self):
        from sklearn.svm import SVC
        from sklearn.ensemble import RandomForestClassifier
        from sklearn.neighbors import KNeighborsClassifier
        from sklearn.naive_bayes import GaussianNB
        from sklearn.tree import DecisionTreeClassifier
        from sklearn.linear_model import LogisticRegression

        return {
            "SVM": SVC(kernel="rbf", C=1.0, gamma="scale", probability=True, random_state=42),
            "Random Forest": RandomForestClassifier(n_estimators=100, max_depth=10, random_state=42, n_jobs=-1),
            "KNN": KNeighborsClassifier(n_neighbors=5, metric="euclidean"),
            "Naive Bayes": GaussianNB(),
            "Decision Tree": DecisionTreeClassifier(max_depth=10, random_state=42),
            "Logistic Regression": LogisticRegression(max_iter=500, C=1.0, random_state=42, solver="lbfgs"),
        }

    def train_all(self, X_train: np.ndarray, y_train: np.ndarray,
                  X_test: np.ndarray, y_test: np.ndarray) -> Dict[str, Any]:
        """Train all ML algorithms and collect metrics."""
        from sklearn.preprocessing import StandardScaler, LabelEncoder
        from sklearn.metrics import (
            accuracy_score, precision_score, recall_score, f1_score,
            confusion_matrix, roc_auc_score, classification_report
        )

        # Scale features
        self.scaler = StandardScaler()
        X_train_s = self.scaler.fit_transform(X_train)
        X_test_s = self.scaler.transform(X_test)

        models = self._get_models()
        results = {}

        for name, model in models.items():
            print(f"[ML] Training {name}...")
            t0 = time.time()
            model.fit(X_train_s, y_train)
            train_time = time.time() - t0

            t1 = time.time()
            y_pred = model.predict(X_test_s)
            pred_time = time.time() - t1

            acc = accuracy_score(y_test, y_pred)
            prec = precision_score(y_test, y_pred, average="weighted", zero_division=0)
            rec = recall_score(y_test, y_pred, average="weighted", zero_division=0)
            f1 = f1_score(y_test, y_pred, average="weighted", zero_division=0)
            cm = confusion_matrix(y_test, y_pred)

            # ROC AUC (multi-class OvR)
            try:
                if hasattr(model, "predict_proba"):
                    y_prob = model.predict_proba(X_test_s)
                    n_cls = len(np.unique(y_test))
                    if n_cls == y_prob.shape[1]:
                        auc = roc_auc_score(y_test, y_prob, multi_class="ovr", average="weighted")
                    else:
                        auc = 0.0
                else:
                    auc = 0.0
            except Exception:
                auc = 0.0

            # Sensitivity/Specificity (binary approximation for multi-class)
            tn_total, fp_total, fn_total, tp_total = 0, 0, 0, 0
            for cls in range(cm.shape[0]):
                tp = cm[cls, cls]
                fn = cm[cls, :].sum() - tp
                fp = cm[:, cls].sum() - tp
                tn = cm.sum() - tp - fn - fp
                tp_total += tp; fn_total += fn
                fp_total += fp; tn_total += tn

            sensitivity = tp_total / (tp_total + fn_total + 1e-8)
            specificity = tn_total / (tn_total + fp_total + 1e-8)

            results[name] = {
                "accuracy": round(acc * 100, 2),
                "precision": round(prec * 100, 2),
                "recall": round(rec * 100, 2),
                "f1_score": round(f1 * 100, 2),
                "sensitivity": round(sensitivity * 100, 2),
                "specificity": round(specificity * 100, 2),
                "roc_auc": round(auc * 100, 2),
                "train_time_ms": round(train_time * 1000, 1),
                "pred_time_ms": round(pred_time * 1000, 1),
                "confusion_matrix": cm.tolist(),
                "classification_report": classification_report(
                    y_test, y_pred,
                    target_names=[FRACTURE_CLASSES[i] for i in np.unique(y_test)],
                    zero_division=0
                ),
            }
            self.models[name] = model

        self.results = results
        return results

    def rule_based_classify(self, features: np.ndarray) -> Tuple[str, float]:
        """
        Rule-based classification using hand-crafted thresholds on image features.
        Uses edge density, gradient magnitude, and pixel statistics.
        """
        # Feature indices (based on extract_opencv_features output):
        # 0-15: quad stats (mean/std/skew/kurt) x4
        # 16-19: gradient stats
        # 20: edge density
        # 21-36: histogram bins
        # 37-38: CLAHE stats
        # 39: laplacian variance
        if len(features) < 25:
            return "Normal Bone", 0.6

        mean_intensity = features[0]
        std_intensity = features[1]
        edge_density = features[20] if len(features) > 20 else 0.1
        gradient_mean = features[16] if len(features) > 16 else 0.0
        laplacian_var = features[-1] if len(features) > 1 else 0.0

        # Rules based on radiological patterns
        if edge_density < 0.05 and std_intensity < 0.15:
            return "Normal Bone", 0.80
        elif laplacian_var > 500 and edge_density > 0.25:
            return "Comminuted Fracture", 0.78
        elif edge_density > 0.20 and gradient_mean > 30:
            return "Transverse Fracture", 0.74
        elif gradient_mean > 20 and std_intensity > 0.25:
            return "Oblique Fracture", 0.72
        elif laplacian_var > 200 and edge_density > 0.15:
            return "Stress Fracture", 0.70
        elif mean_intensity < 0.3 and edge_density > 0.10:
            return "Compression Fracture", 0.68
        else:
            return "Closed (Simple) Fracture", 0.65

    def predict_single(self, features: np.ndarray, algorithm: str = "Random Forest") -> Dict:
        """Predict fracture type for a single feature vector."""
        if algorithm not in self.models:
            fracture_name, conf = self.rule_based_classify(features)
            return {
                "algorithm": "Rule-Based",
                "prediction": fracture_name,
                "confidence": conf * 100,
                "class_idx": FRACTURE_CLASSES.index(fracture_name) if fracture_name in FRACTURE_CLASSES else 0,
            }

        model = self.models[algorithm]
        if self.scaler:
            features = self.scaler.transform(features.reshape(1, -1))
        else:
            features = features.reshape(1, -1)

        pred_idx = model.predict(features)[0]
        confidence = 0.0
        if hasattr(model, "predict_proba"):
            proba = model.predict_proba(features)[0]
            confidence = float(proba.max()) * 100

        return {
            "algorithm": algorithm,
            "prediction": FRACTURE_CLASSES[pred_idx % N_CLASSES],
            "confidence": round(confidence, 2),
            "class_idx": int(pred_idx),
        }


# ─── 5. CLUSTERING ────────────────────────────────────────────────────────────

def run_clustering(X: np.ndarray) -> Dict:
    """K-Means and Hierarchical clustering analysis."""
    from sklearn.cluster import KMeans, AgglomerativeClustering
    from sklearn.preprocessing import StandardScaler
    from sklearn.metrics import silhouette_score

    scaler = StandardScaler()
    X_s = scaler.fit_transform(X)

    # K-Means
    kmeans = KMeans(n_clusters=min(N_CLASSES, len(X)), random_state=42, n_init=10)
    km_labels = kmeans.fit_predict(X_s)
    km_sil = silhouette_score(X_s, km_labels) if len(np.unique(km_labels)) > 1 else 0

    # Hierarchical
    n_clusters = min(N_CLASSES, len(X))
    hier = AgglomerativeClustering(n_clusters=n_clusters, linkage="ward")
    hier_labels = hier.fit_predict(X_s)
    hier_sil = silhouette_score(X_s, hier_labels) if len(np.unique(hier_labels)) > 1 else 0

    return {
        "kmeans": {
            "n_clusters": n_clusters,
            "silhouette_score": round(km_sil, 4),
            "inertia": round(float(kmeans.inertia_), 2),
            "labels": km_labels.tolist(),
        },
        "hierarchical": {
            "n_clusters": n_clusters,
            "silhouette_score": round(hier_sil, 4),
            "linkage": "ward",
            "labels": hier_labels.tolist(),
        },
    }


# ─── 6. APRIORI — PATIENT METADATA ASSOCIATION RULES ─────────────────────────

def run_apriori_on_metadata(transactions: List[List[str]],
                            min_support: float = 0.1,
                            min_confidence: float = 0.5) -> List[Dict]:
    """
    Apriori algorithm on patient metadata transactions.
    Each transaction = [age_group, gender, accident_type, bone_type, fracture_type, treatment, recovery]
    Returns association rules with support, confidence, lift.
    """
    # Minimal Apriori implementation (no external library dependency)
    from itertools import combinations
    from collections import defaultdict

    n = len(transactions)
    if n == 0:
        return []

    def get_support(itemset, txns):
        count = sum(1 for t in txns if set(itemset).issubset(set(t)))
        return count / n

    # Frequent 1-itemsets
    item_counts = defaultdict(int)
    for t in transactions:
        for item in set(t):
            item_counts[item] += 1

    freq_items = {frozenset([item]) for item, c in item_counts.items() if c / n >= min_support}

    current = freq_items

    # Generate frequent k-itemsets (up to 3 items)
    all_freq_sets = list(freq_items)
    for k in range(2, 4):
        candidates = set()
        for a, b in combinations(current, 2):
            union = a | b
            if len(union) == k:
                candidates.add(union)

        current = set()
        for cand in candidates:
            sup = get_support(list(cand), transactions)
            if sup >= min_support:
                current.add(cand)
                all_freq_sets.append(cand)

    # Generate rules
    rules = []
    for itemset in all_freq_sets:
        if len(itemset) < 2:
            continue
        for k in range(1, len(itemset)):
            for antecedent in combinations(itemset, k):
                antecedent = frozenset(antecedent)
                consequent = itemset - antecedent
                if not consequent:
                    continue
                sup_ant = get_support(list(antecedent), transactions)
                sup_rule = get_support(list(itemset), transactions)
                conf = sup_rule / sup_ant if sup_ant > 0 else 0
                if conf >= min_confidence:
                    sup_cons = get_support(list(consequent), transactions)
                    lift = conf / sup_cons if sup_cons > 0 else 0
                    rules.append({
                        "antecedent": list(antecedent),
                        "consequent": list(consequent),
                        "support": round(sup_rule, 4),
                        "confidence": round(conf, 4),
                        "lift": round(lift, 4),
                    })

    return sorted(rules, key=lambda x: x["lift"], reverse=True)[:50]


def generate_sample_transactions() -> List[List[str]]:
    """Generate sample patient metadata transactions for Apriori analysis."""
    import random
    random.seed(42)

    age_groups = ["Youth (0-17)", "Young Adult (18-35)", "Middle Age (36-55)", "Senior (56+)"]
    genders = ["Male", "Female"]
    accidents = ["Sports Injury", "Fall", "Road Traffic Accident", "Workplace Injury", "Pathological"]
    bones = ["Radius", "Femur", "Tibia", "Humerus", "Spine", "Clavicle", "Fibula"]
    fractures = ["Transverse Fracture", "Oblique Fracture", "Comminuted Fracture",
                 "Greenstick Fracture", "Stress Fracture", "Compression Fracture",
                 "Closed (Simple) Fracture"]
    treatments = ["Cast Immobilization", "Surgical Fixation", "Conservative Management",
                  "Physiotherapy", "Intramedullary Nail"]
    recovery = ["4-6 weeks", "6-12 weeks", "3-6 months", ">6 months"]

    # Realistic association patterns
    transactions = []
    n = 200

    for _ in range(n):
        age = random.choice(age_groups)
        gender = random.choice(genders)
        accident = random.choice(accidents)

        # Realistic correlations
        if age == "Senior (56+)":
            bone = random.choice(["Femur", "Spine", "Radius"])
            fracture = random.choice(["Compression Fracture", "Closed (Simple) Fracture", "Stress Fracture"])
            rec = random.choice(["6-12 weeks", "3-6 months", ">6 months"])
        elif age == "Youth (0-17)":
            bone = random.choice(["Radius", "Clavicle", "Humerus"])
            fracture = random.choice(["Greenstick Fracture", "Closed (Simple) Fracture", "Transverse Fracture"])
            rec = random.choice(["4-6 weeks", "6-12 weeks"])
        elif accident == "Sports Injury":
            bone = random.choice(["Tibia", "Fibula", "Clavicle"])
            fracture = random.choice(["Stress Fracture", "Oblique Fracture", "Transverse Fracture"])
            rec = random.choice(["6-12 weeks", "3-6 months"])
        else:
            bone = random.choice(bones)
            fracture = random.choice(fractures)
            rec = random.choice(recovery)

        treatment = random.choice(treatments)
        transactions.append([age, gender, accident, bone, fracture, treatment, rec])

    return transactions


# ─── 7. VISUALIZATION DATA ────────────────────────────────────────────────────

def prepare_visualization_data(results: Dict[str, Any]) -> Dict:
    """Prepare data for frontend charts."""
    names = list(results.keys())

    return {
        "model_names": names,
        "accuracy": [results[n]["accuracy"] for n in names],
        "precision": [results[n]["precision"] for n in names],
        "recall": [results[n]["recall"] for n in names],
        "f1_score": [results[n]["f1_score"] for n in names],
        "sensitivity": [results[n]["sensitivity"] for n in names],
        "specificity": [results[n]["specificity"] for n in names],
        "roc_auc": [results[n]["roc_auc"] for n in names],
        "train_time": [results[n]["train_time_ms"] for n in names],
        "pred_time": [results[n]["pred_time_ms"] for n in names],
        "best_model": max(names, key=lambda n: results[n]["f1_score"]),
    }


# ─── 8. FULL PIPELINE RUNNER ─────────────────────────────────────────────────

def run_full_ml_pipeline(image_paths: List[str] = None) -> Dict:
    """
    Run the complete ML pipeline:
    1. Preprocess images
    2. Extract features
    3. Train all algorithms
    4. Evaluate and compare
    5. Run clustering
    6. Run Apriori
    Returns comprehensive results dict.
    """
    from sklearn.model_selection import train_test_split

    print("[ML Pipeline] Starting full pipeline...")

    # Generate/load dataset
    if image_paths and len(image_paths) >= 20:
        print(f"[ML Pipeline] Processing {len(image_paths)} real images...")
        images = batch_preprocess(image_paths)
        X = extract_features_batch(images)
        # Labels would come from annotations in real use
        y = np.random.randint(0, N_CLASSES, len(X))
    else:
        print("[ML Pipeline] Using synthetic dataset (no real images provided)...")
        X, y = generate_synthetic_dataset(n_samples=560, n_classes=N_CLASSES, n_features=42)

    # Split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )
    print(f"[ML Pipeline] Train: {len(X_train)}, Test: {len(X_test)}")

    # Train all models
    pipeline = MLPipeline()
    ml_results = pipeline.train_all(X_train, y_train, X_test, y_test)

    # Clustering (on a subset for speed)
    cluster_data = run_clustering(X_test[:min(100, len(X_test))])

    # Apriori on synthetic metadata
    transactions = generate_sample_transactions()
    apriori_rules = run_apriori_on_metadata(transactions, min_support=0.1, min_confidence=0.5)

    # Visualization data
    viz_data = prepare_visualization_data(ml_results)

    return {
        "ml_results": ml_results,
        "clustering": cluster_data,
        "apriori_rules": apriori_rules,
        "visualization": viz_data,
        "dataset_info": {
            "total_samples": len(X),
            "train_samples": len(X_train),
            "test_samples": len(X_test),
            "n_classes": N_CLASSES,
            "n_features": X.shape[1],
            "class_names": FRACTURE_CLASSES,
        },
        "metadata_transactions": len(transactions),
    }


if __name__ == "__main__":
    results = run_full_ml_pipeline()
    print("\n=== MODEL COMPARISON ===")
    print(f"{'Model':<22} {'Acc%':>6} {'F1%':>6} {'AUC%':>6} {'TrainMs':>8}")
    print("-" * 55)
    for name, r in results["ml_results"].items():
        print(f"{name:<22} {r['accuracy']:>6.1f} {r['f1_score']:>6.1f} {r['roc_auc']:>6.1f} {r['train_time_ms']:>8.1f}")
    print(f"\nBest model: {results['visualization']['best_model']}")
    print(f"Apriori rules found: {len(results['apriori_rules'])}")
    print("[ML Pipeline] Complete!")
