from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from server.database import get_db
from server import models, schemas
from server.auth import get_current_user
from server.services.pdf_service import build_report

router = APIRouter()


@router.post("/report", response_model=schemas.ReportOut)
def generate_report(
    body: schemas.ReportCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    scan = db.query(models.Scan).filter(
        models.Scan.id == body.scan_id,
        models.Scan.user_id == current_user.id,
    ).first()
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")

    if scan.status != "done" or not scan.prediction:
        raise HTTPException(status_code=400, detail="Prediction not ready")

    # Delete existing report if any
    existing = db.query(models.Report).filter(models.Report.scan_id == scan.id).first()
    if existing:
        db.delete(existing)
        db.commit()

    pred = scan.prediction
    patient = scan.patient

    pdf_path = build_report(
        scan_id=scan.id,
        result=pred.result,
        confidence=pred.confidence,
        bone_type=pred.bone_type,
        location=pred.location,
        ai_explanation=pred.ai_explanation,
        recommendations=pred.recommendations,
        severity=pred.severity,
        scan_image_path=scan.image_path,
        annotated_image_path=scan.annotated_image_path,
        patient_name=patient.name if patient else "Anonymous",
        patient_age=patient.age if patient else None,
        patient_gender=patient.gender if patient else None,
        doctor_notes=body.doctor_notes,
    )

    report = models.Report(
        scan_id=scan.id,
        user_id=current_user.id,
        report_path=pdf_path,
        doctor_notes=body.doctor_notes,
    )
    db.add(report)
    db.commit()
    db.refresh(report)
    return report


@router.get("/report/{report_id}/download")
def download_report(
    report_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user),
):
    report = db.query(models.Report).filter(
        models.Report.id == report_id,
        models.Report.user_id == current_user.id,
    ).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    return FileResponse(
        report.report_path,
        media_type="application/pdf",
        filename=f"bonevision_report_{report_id}.pdf",
    )
