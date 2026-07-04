"""PDF report generation for BoneVision AI."""
import os
import uuid
from datetime import datetime
from io import BytesIO
from typing import Optional

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Image as RLImage,
    Table, TableStyle, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

REPORT_DIR = os.getenv("REPORT_DIR", "reports")

# ─── Colors ───────────────────────────────────────────────────────────────────
BLUE = colors.HexColor("#1E40AF")
BLUE_LIGHT = colors.HexColor("#DBEAFE")
BLUE_MID = colors.HexColor("#3B82F6")
RED = colors.HexColor("#DC2626")
RED_LIGHT = colors.HexColor("#FEE2E2")
GREEN = colors.HexColor("#16A34A")
GREEN_LIGHT = colors.HexColor("#DCFCE7")
GRAY = colors.HexColor("#6B7280")
GRAY_LIGHT = colors.HexColor("#F3F4F6")
DARK = colors.HexColor("#111827")


def build_report(
    scan_id: int,
    result: str,
    confidence: float,
    bone_type: Optional[str],
    location: Optional[str],
    ai_explanation: Optional[str],
    recommendations: Optional[str],
    severity: Optional[str],
    scan_image_path: Optional[str],
    annotated_image_path: Optional[str],
    patient_name: Optional[str] = "N/A",
    patient_age: Optional[int] = None,
    patient_gender: Optional[str] = None,
    doctor_notes: Optional[str] = None,
) -> str:
    """Generate a professional PDF report and return the file path."""
    os.makedirs(REPORT_DIR, exist_ok=True)
    filename = f"report_{scan_id}_{uuid.uuid4().hex[:8]}.pdf"
    filepath = os.path.join(REPORT_DIR, filename)

    doc = SimpleDocTemplate(
        filepath,
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=20 * mm,
        bottomMargin=20 * mm,
    )

    styles = getSampleStyleSheet()
    story = []

    # ─── Header ───────────────────────────────────────────────────────────────
    header_data = [[
        Paragraph(
            '<font color="#1E40AF" size="20"><b>BoneVision AI</b></font><br/>'
            '<font color="#6B7280" size="9">AI-Powered Bone Fracture Detection System</font>',
            styles["Normal"]
        ),
        Paragraph(
            f'<font color="#6B7280" size="8">Report Date: {datetime.now().strftime("%B %d, %Y %H:%M")}<br/>'
            f'Scan ID: #{scan_id}<br/>'
            f'Report ID: {uuid.uuid4().hex[:12].upper()}</font>',
            ParagraphStyle("right", parent=styles["Normal"], alignment=TA_RIGHT)
        ),
    ]]
    header_table = Table(header_data, colWidths=[100 * mm, 70 * mm])
    header_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(header_table)
    story.append(HRFlowable(width="100%", thickness=2, color=BLUE))
    story.append(Spacer(1, 6 * mm))

    # ─── Result Banner ────────────────────────────────────────────────────────
    is_fracture = result == "Fracture"
    banner_color = RED_LIGHT if is_fracture else GREEN_LIGHT
    text_color = "#DC2626" if is_fracture else "#16A34A"
    icon = "⚠ FRACTURE DETECTED" if is_fracture else "✓ NO FRACTURE DETECTED"

    result_para = Paragraph(
        f'<font color="{text_color}" size="16"><b>{icon}</b></font><br/>'
        f'<font color="#374151" size="11">Confidence: <b>{confidence:.1f}%</b></font>',
        ParagraphStyle("center_result", parent=styles["Normal"], alignment=TA_CENTER)
    )
    banner_table = Table([[result_para]], colWidths=[170 * mm])
    banner_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), banner_color),
        ("ROUNDEDCORNERS", [8]),
        ("TOPPADDING", (0, 0), (-1, -1), 10),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 10),
        ("LEFTPADDING", (0, 0), (-1, -1), 15),
        ("RIGHTPADDING", (0, 0), (-1, -1), 15),
    ]))
    story.append(banner_table)
    story.append(Spacer(1, 6 * mm))

    # ─── Patient + Clinical Info ───────────────────────────────────────────────
    info_style = ParagraphStyle("info", parent=styles["Normal"], fontSize=9, leading=14)
    label_style = ParagraphStyle("label", parent=styles["Normal"], fontSize=8, textColor=GRAY)

    def info_cell(label, value):
        return [
            Paragraph(label.upper(), label_style),
            Paragraph(f"<b>{value or 'N/A'}</b>", info_style),
        ]

    info_data = [
        [
            Table([info_cell("Patient Name", patient_name)]),
            Table([info_cell("Age", str(patient_age) if patient_age else "N/A")]),
            Table([info_cell("Gender", patient_gender)]),
        ],
        [
            Table([info_cell("Bone", bone_type)]),
            Table([info_cell("Location", location)]),
            Table([info_cell("Severity", severity.capitalize() if severity else "N/A")]),
        ],
    ]

    info_table = Table(info_data, colWidths=[57 * mm, 57 * mm, 56 * mm])
    info_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), GRAY_LIGHT),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("LINEBELOW", (0, 0), (-1, 0), 0.5, colors.white),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.white),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 6 * mm))

    # ─── Images ───────────────────────────────────────────────────────────────
    img_w = 78 * mm
    img_h = 60 * mm

    def try_image(path):
        if path and os.path.exists(path):
            try:
                return RLImage(path, width=img_w, height=img_h, kind="proportional")
            except Exception:
                pass
        return Paragraph("<font color='#9CA3AF'>Image not available</font>", styles["Normal"])

    orig_img = try_image(scan_image_path)
    ann_img = try_image(annotated_image_path)

    img_label_style = ParagraphStyle("img_label", parent=styles["Normal"],
                                      fontSize=8, textColor=GRAY, alignment=TA_CENTER)
    img_data = [[
        Table([[orig_img], [Paragraph("Original X-Ray", img_label_style)]]),
        Table([[ann_img], [Paragraph("AI Annotated (Fracture Highlighted)", img_label_style)]]),
    ]]
    img_table = Table(img_data, colWidths=[85 * mm, 85 * mm])
    img_table.setStyle(TableStyle([
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
    ]))
    story.append(img_table)
    story.append(Spacer(1, 6 * mm))

    # ─── AI Explanation ───────────────────────────────────────────────────────
    section_title_style = ParagraphStyle(
        "section_title", parent=styles["Normal"],
        fontSize=11, textColor=BLUE, fontName="Helvetica-Bold", spaceBefore=4
    )
    body_style = ParagraphStyle("body", parent=styles["Normal"], fontSize=9, leading=13)

    story.append(Paragraph("AI Analysis", section_title_style))
    story.append(HRFlowable(width="100%", thickness=0.5, color=BLUE_LIGHT))
    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph(ai_explanation or "No analysis available.", body_style))
    story.append(Spacer(1, 5 * mm))

    # ─── Recommendations ──────────────────────────────────────────────────────
    story.append(Paragraph("Clinical Recommendations", section_title_style))
    story.append(HRFlowable(width="100%", thickness=0.5, color=BLUE_LIGHT))
    story.append(Spacer(1, 3 * mm))
    if recommendations:
        for line in recommendations.strip().split("\n"):
            story.append(Paragraph(line.strip(), body_style))
    story.append(Spacer(1, 5 * mm))

    # ─── Doctor Notes ─────────────────────────────────────────────────────────
    if doctor_notes:
        story.append(Paragraph("Physician Notes", section_title_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=BLUE_LIGHT))
        story.append(Spacer(1, 3 * mm))
        notes_table = Table(
            [[Paragraph(doctor_notes, body_style)]],
            colWidths=[170 * mm]
        )
        notes_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), BLUE_LIGHT),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
            ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ]))
        story.append(notes_table)
        story.append(Spacer(1, 5 * mm))

    # ─── Disclaimer ───────────────────────────────────────────────────────────
    disclaimer_style = ParagraphStyle(
        "disclaimer", parent=styles["Normal"],
        fontSize=7, textColor=GRAY, alignment=TA_CENTER
    )
    story.append(HRFlowable(width="100%", thickness=0.5, color=colors.lightgrey))
    story.append(Spacer(1, 3 * mm))
    story.append(Paragraph(
        "DISCLAIMER: This report is generated by an AI system and is intended to assist medical professionals, "
        "not replace clinical judgment. All findings must be verified by a qualified radiologist or physician. "
        "BoneVision AI is not liable for clinical decisions made solely on the basis of this report.",
        disclaimer_style
    ))

    doc.build(story)
    return filepath
