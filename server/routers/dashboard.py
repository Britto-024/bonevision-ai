from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func

from server.database import get_db
from server import models, schemas
from server.auth import get_current_user

router = APIRouter()


@router.get("/dashboard", response_model=schemas.DashboardStats)
def dashboard(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    # Total scans for this user
    total_scans = db.query(func.count(models.Scan.id)).filter(
        models.Scan.user_id == current_user.id
    ).scalar()

    # Fractures vs no fracture
    fractures = db.query(func.count(models.Prediction.id)).join(
        models.Scan, models.Prediction.scan_id == models.Scan.id
    ).filter(
        models.Scan.user_id == current_user.id,
        models.Prediction.result == "Fracture",
    ).scalar()

    no_fracture = db.query(func.count(models.Prediction.id)).join(
        models.Scan, models.Prediction.scan_id == models.Scan.id
    ).filter(
        models.Scan.user_id == current_user.id,
        models.Prediction.result == "No Fracture",
    ).scalar()

    # Average confidence as accuracy proxy
    avg_conf = db.query(func.avg(models.Prediction.confidence)).join(
        models.Scan, models.Prediction.scan_id == models.Scan.id
    ).filter(
        models.Scan.user_id == current_user.id,
    ).scalar()

    # Recent scans
    recent_scans = (
        db.query(models.Scan)
        .filter(models.Scan.user_id == current_user.id)
        .order_by(models.Scan.created_at.desc())
        .limit(5)
        .all()
    )

    return schemas.DashboardStats(
        total_scans=total_scans or 0,
        fractures_detected=fractures or 0,
        no_fracture=no_fracture or 0,
        accuracy_rate=round(float(avg_conf or 0), 2),
        recent_scans=recent_scans,
    )
