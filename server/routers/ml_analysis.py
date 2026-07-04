"""
ML Analysis endpoints — preprocessing visualization, model comparison,
clustering, Apriori association rules, explainable AI.
"""
import os
import uuid
import json
import base64
import numpy as np
import cv2
from io import BytesIO
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import JSONResponse
from fastapi.encoders import jsonable_encoder
from PIL import Image

from server.auth import get_current_user
from server import models

router = APIRouter()
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")


class NumpyEncoder(json.JSONEncoder):
    """JSON encoder that handles numpy types."""
    def default(self, obj):
        if isinstance(obj, (np.integer,)):
            return int(obj)
        elif isinstance(obj, (np.floating,)):
            return float(obj)
        elif isinstance(obj, np.ndarray):
            return obj.tolist()
        return super().default(obj)


def convert_numpy(obj):
    """Recursively convert numpy types to native Python types."""
    if isinstance(obj, dict):
        return {k: convert_numpy(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [convert_numpy(i) for i in obj]
    elif isinstance(obj, (np.integer,)):
        return int(obj)
    elif isinstance(obj, (np.floating,)):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    return obj


# ─── Helpers ──────────────────────────────────────────────────────────────────

def img_to_b64(img_np: np.ndarray) -> str:
    """Convert numpy image (uint8) to base64 JPEG string."""
    if img_np.dtype != np.uint8:
        img_np = (img_np * 255).astype(np.uint8)
    success, buf = cv2.imencode(".jpg", img_np, [cv2.IMWRITE_JPEG_QUALITY, 85])
    if not success:
        return ""
    return "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode()


def ensure_3ch(img: np.ndarray) -> np.ndarray:
    if len(img.shape) == 2:
        return cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    return img


# ─── 1. PREPROCESSING VISUALIZATION ──────────────────────────────────────────

@router.post("/ml/preprocess")
async def preprocess_image(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
):
    """
    Run full preprocessing pipeline and return all steps as base64 images.
    """
    try:
        from ai.ml_pipeline import preprocess_image as _preprocess
    except ImportError:
        raise HTTPException(500, "ML pipeline not available")

    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img_bgr = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)
    if img_bgr is None:
        raise HTTPException(400, "Invalid image")

    _, steps = _preprocess(img_bgr)

    step_labels = {
        "01_grayscale": "Grayscale Conversion",
        "02_resized": "Resize (224×224)",
        "03_gaussian_blur": "Gaussian Blur (Noise Removal)",
        "04_median_filter": "Median Filter",
        "05_hist_equalization": "Histogram Equalization",
        "06_clahe": "CLAHE",
        "07_edge_detection": "Edge Detection (Canny)",
        "08_bone_segmentation": "Bone Segmentation (Otsu)",
        "09_roi": "ROI Extraction",
        "10_normalized": "Normalized Output",
    }

    return {
        "steps": [
            {
                "key": k,
                "label": step_labels.get(k, k),
                "image": img_to_b64(ensure_3ch(v)),
            }
            for k, v in steps.items()
        ]
    }


# ─── 2. FEATURE EXTRACTION ────────────────────────────────────────────────────

@router.post("/ml/features")
async def extract_features(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
):
    """Extract OpenCV hand-crafted features from an uploaded X-ray."""
    try:
        from ai.ml_pipeline import preprocess_image as _preprocess, extract_opencv_features
    except ImportError:
        raise HTTPException(500, "ML pipeline not available")

    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise HTTPException(400, "Invalid image")

    norm, _ = _preprocess(img)
    features = extract_opencv_features(norm)

    feature_names = (
        [f"Q{q+1}_{stat}" for q in range(4) for stat in ["mean", "std", "skewness", "kurtosis"]]
        + ["gradient_mean", "gradient_std", "gradient_max", "gradient_p75"]
        + ["edge_density"]
        + [f"hist_bin_{i}" for i in range(16)]
        + ["clahe_mean", "clahe_std"]
        + ["laplacian_variance"]
    )

    return {
        "n_features": int(len(features)),
        "features": [
            {"name": feature_names[i] if i < len(feature_names) else f"f{i}", "value": float(features[i])}
            for i in range(len(features))
        ],
    }


# ─── 3. ML MODEL COMPARISON ───────────────────────────────────────────────────

@router.get("/ml/comparison")
def get_model_comparison(
    current_user: models.User = Depends(get_current_user),
):
    """
    Run all ML algorithms on synthetic dataset and return comparison table.
    Results are cached in memory after first call.
    """
    try:
        from ai.ml_pipeline import run_full_ml_pipeline
    except ImportError:
        raise HTTPException(500, "ML pipeline not available")

    # Check cache
    cache_path = os.path.join(UPLOAD_DIR, "_ml_cache.json")
    if os.path.exists(cache_path):
        try:
            with open(cache_path) as f:
                return json.load(f)
        except Exception:
            pass

    results = run_full_ml_pipeline()

    # Prepare compact response for frontend
    comparison_rows = []
    for name, r in results["ml_results"].items():
        comparison_rows.append({
            "model": name,
            "accuracy": r["accuracy"],
            "precision": r["precision"],
            "recall": r["recall"],
            "f1_score": r["f1_score"],
            "sensitivity": r["sensitivity"],
            "specificity": r["specificity"],
            "roc_auc": r["roc_auc"],
            "train_time_ms": r["train_time_ms"],
            "pred_time_ms": r["pred_time_ms"],
            "confusion_matrix": r["confusion_matrix"],
        })

    # Sort by F1
    comparison_rows.sort(key=lambda x: x["f1_score"], reverse=True)
    best_model = comparison_rows[0]["model"] if comparison_rows else ""

    response = {
        "comparison": comparison_rows,
        "best_model": best_model,
        "visualization": results["visualization"],
        "dataset_info": results["dataset_info"],
        "clustering": results["clustering"],
        "apriori_rules": results["apriori_rules"][:20],  # Top 20 rules
        "metadata_transactions": results["metadata_transactions"],
    }

    # Cache
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    with open(cache_path, "w") as f:
        json.dump(convert_numpy(response), f, cls=NumpyEncoder)

    return convert_numpy(response)


# ─── 4. APRIORI RULES ─────────────────────────────────────────────────────────

@router.get("/ml/apriori")
def get_apriori_rules(
    min_support: float = 0.1,
    min_confidence: float = 0.5,
    current_user: models.User = Depends(get_current_user),
):
    """Generate Apriori association rules on patient metadata."""
    try:
        from ai.ml_pipeline import run_apriori_on_metadata, generate_sample_transactions
    except ImportError:
        raise HTTPException(500, "ML pipeline not available")

    transactions = generate_sample_transactions()
    rules = run_apriori_on_metadata(transactions, min_support=min_support, min_confidence=min_confidence)

    return {
        "rules": rules,
        "total_transactions": len(transactions),
        "total_rules": len(rules),
        "parameters": {"min_support": min_support, "min_confidence": min_confidence},
    }


# ─── 5. RULE-BASED PREDICTION ─────────────────────────────────────────────────

@router.post("/ml/rule-based")
async def rule_based_predict(
    file: UploadFile = File(...),
    current_user: models.User = Depends(get_current_user),
):
    """Apply rule-based classification to an X-ray image."""
    try:
        from ai.ml_pipeline import preprocess_image as _preprocess, extract_opencv_features, MLPipeline
    except ImportError:
        raise HTTPException(500, "ML pipeline not available")

    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise HTTPException(400, "Invalid image")

    norm, _ = _preprocess(img)
    features = extract_opencv_features(norm)

    pipeline = MLPipeline()
    result = pipeline.rule_based_classify(features)

    return {
        "algorithm": "Rule-Based Classification",
        "prediction": result[0],
        "confidence": round(result[1] * 100, 2),
        "rules_applied": [
            "Edge density threshold analysis",
            "Gradient magnitude assessment",
            "Laplacian variance (sharpness) measure",
            "Pixel intensity distribution",
            "CLAHE-enhanced feature comparison",
        ],
    }


# ─── 6. INVALIDATE CACHE ──────────────────────────────────────────────────────

@router.delete("/ml/cache")
def clear_ml_cache(current_user: models.User = Depends(get_current_user)):
    """Clear the ML results cache to force re-training."""
    cache_path = os.path.join(UPLOAD_DIR, "_ml_cache.json")
    if os.path.exists(cache_path):
        os.remove(cache_path)
    return {"message": "Cache cleared. Next /ml/comparison call will re-train all models."}
