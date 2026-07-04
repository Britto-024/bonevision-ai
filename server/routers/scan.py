import os
import uuid
import shutil
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request
from sqlalchemy.orm import Session

from server.database import get_db
from server import models, schemas
from server.auth import get_current_user
from server.middleware.rate_limit import limiter

router = APIRouter()

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/tiff"}
MAX_SIZE_BYTES = 20 * 1024 * 1024  # 20 MB
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "uploads")


@router.post("/upload", response_model=schemas.ScanOut)
@limiter.limit("20/minute")
async def upload_scan(
    request: Request,
    file: UploadFile = File(...),
    patient_name: Optional[str] = Form(None),
    patient_age: Optional[int] = Form(None),
    patient_gender: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # Validate file type
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: JPEG, PNG, WEBP, TIFF"
        )

    # Read file and check size
    contents = await file.read()
    if len(contents) > MAX_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="File too large. Maximum 20MB allowed.")

    # Save file
    ext = file.filename.split(".")[-1] if file.filename else "jpg"
    filename = f"{uuid.uuid4()}.{ext}"
    file_path = os.path.join(UPLOAD_DIR, filename)

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    with open(file_path, "wb") as f:
        f.write(contents)

    # Create patient if info provided
    patient = None
    if patient_name:
        patient = models.Patient(
            name=patient_name,
            age=patient_age,
            gender=patient_gender,
            patient_id=f"PT-{uuid.uuid4().hex[:8].upper()}",
        )
        db.add(patient)
        db.flush()

    # Create scan record
    scan = models.Scan(
        user_id=current_user.id,
        patient_id=patient.id if patient else None,
        image_path=file_path,
        original_filename=file.filename,
        file_size=len(contents),
        status="pending",
    )
    db.add(scan)
    db.commit()
    db.refresh(scan)

    # Log
    log = models.AuditLog(
        user_id=current_user.id,
        action="upload",
        resource="scan",
        resource_id=scan.id,
        ip_address=request.client.host if request.client else "unknown",
        user_agent=request.headers.get("user-agent", ""),
    )
    db.add(log)
    db.commit()

    return scan


@router.post("/predict/{scan_id}", response_model=schemas.ScanOut)
async def predict(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    scan = db.query(models.Scan).filter(
        models.Scan.id == scan_id,
        models.Scan.user_id == current_user.id,
    ).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    if scan.status == "done":
        return scan

    # Update status to processing
    scan.status = "processing"
    db.commit()

    try:
        # Import here to avoid loading torch at startup
        from ai.inference import predict_fracture

        pred_dict, annotated_path, heatmap_path = predict_fracture(scan.image_path)

        # Update scan with results
        scan.annotated_image_path = annotated_path
        scan.heatmap_path = heatmap_path
        scan.status = "done"

        # Create prediction record
        prediction = models.Prediction(
            scan_id=scan.id,
            result=pred_dict["result"],
            confidence=pred_dict["confidence"],
            bone_type=pred_dict["bone"],
            location=pred_dict["location"],
            bbox=pred_dict["bbox"],
            ai_explanation=pred_dict["explanation"],
            severity=pred_dict.get("severity"),
            recommendations=pred_dict["recommendations"],
        )
        db.add(prediction)
        db.commit()
        db.refresh(scan)

    except Exception as e:
        scan.status = "failed"
        db.commit()
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

    return scan


@router.get("/history", response_model=List[schemas.ScanOut])
def get_history(
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    scans = (
        db.query(models.Scan)
        .filter(models.Scan.user_id == current_user.id)
        .order_by(models.Scan.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )
    return scans


@router.get("/scan/{scan_id}", response_model=schemas.ScanOut)
def get_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    scan = db.query(models.Scan).filter(
        models.Scan.id == scan_id,
        models.Scan.user_id == current_user.id,
    ).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    return scan


@router.delete("/history/{scan_id}")
def delete_scan(
    scan_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    scan = db.query(models.Scan).filter(
        models.Scan.id == scan_id,
        models.Scan.user_id == current_user.id,
    ).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    # Delete physical files
    for path in [scan.image_path, scan.annotated_image_path, scan.heatmap_path]:
        if path and os.path.exists(path):
            os.remove(path)

    db.delete(scan)
    db.commit()
    return {"message": "Scan deleted"}
