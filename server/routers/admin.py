from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List

from server.database import get_db
from server import models, schemas
from server.auth import require_admin

router = APIRouter()


@router.get("/users", response_model=List[schemas.UserOut])
def list_users(
    skip: int = 0, limit: int = 50,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    return db.query(models.User).offset(skip).limit(limit).all()


@router.get("/scans")
def list_all_scans(
    skip: int = 0, limit: int = 50,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    scans = db.query(models.Scan).order_by(models.Scan.created_at.desc()).offset(skip).limit(limit).all()
    return scans


@router.get("/logs", response_model=List[schemas.AuditLogOut])
def get_logs(
    skip: int = 0, limit: int = 100,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    return db.query(models.AuditLog).order_by(models.AuditLog.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/analytics")
def analytics(
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    total_users = db.query(func.count(models.User.id)).scalar()
    total_scans = db.query(func.count(models.Scan.id)).scalar()
    fractures = db.query(func.count(models.Prediction.id)).filter(
        models.Prediction.result == "Fracture"
    ).scalar()
    avg_confidence = db.query(func.avg(models.Prediction.confidence)).scalar()

    return {
        "total_users": total_users,
        "total_scans": total_scans,
        "fractures_detected": fractures,
        "average_confidence": round(float(avg_confidence or 0), 2),
    }


@router.put("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    role: str,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        from fastapi import HTTPException
        raise HTTPException(404, "User not found")
    user.role = role
    db.commit()
    return {"message": f"User {user_id} role updated to {role}"}


@router.delete("/users/{user_id}")
def deactivate_user(
    user_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    user = db.query(models.User).filter(models.User.id == user_id).first()
    if not user:
        from fastapi import HTTPException
        raise HTTPException(404, "User not found")
    user.is_active = False
    db.commit()
    return {"message": "User deactivated"}
