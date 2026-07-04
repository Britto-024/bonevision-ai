from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=8)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    avatar_url: Optional[str]
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(..., min_length=8)


# ── Patient ───────────────────────────────────────────────────────────────────

class PatientCreate(BaseModel):
    name: str
    age: Optional[int] = None
    gender: Optional[str] = None
    patient_id: Optional[str] = None


class PatientOut(BaseModel):
    id: int
    name: str
    age: Optional[int]
    gender: Optional[str]
    patient_id: Optional[str]

    class Config:
        from_attributes = True


# ── Scan ──────────────────────────────────────────────────────────────────────

class ScanOut(BaseModel):
    id: int
    image_path: str
    annotated_image_path: Optional[str]
    heatmap_path: Optional[str]
    original_filename: Optional[str]
    status: str
    created_at: datetime
    patient: Optional[PatientOut]
    prediction: Optional["PredictionOut"]

    class Config:
        from_attributes = True


# ── Prediction ────────────────────────────────────────────────────────────────

class PredictionOut(BaseModel):
    id: int
    result: str
    confidence: float
    bone_type: Optional[str]
    location: Optional[str]
    bbox: Optional[List[int]]
    ai_explanation: Optional[str]
    severity: Optional[str]
    recommendations: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


ScanOut.model_rebuild()


# ── Report ────────────────────────────────────────────────────────────────────

class ReportCreate(BaseModel):
    scan_id: int
    doctor_notes: Optional[str] = None


class ReportOut(BaseModel):
    id: int
    scan_id: int
    report_path: str
    doctor_notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# ── Dashboard ─────────────────────────────────────────────────────────────────

class DashboardStats(BaseModel):
    total_scans: int
    fractures_detected: int
    no_fracture: int
    accuracy_rate: float
    recent_scans: List[ScanOut]


# ── Admin ─────────────────────────────────────────────────────────────────────

class AuditLogOut(BaseModel):
    id: int
    action: str
    resource: str
    resource_id: Optional[int]
    ip_address: Optional[str]
    created_at: datetime
    user: Optional[UserOut]

    class Config:
        from_attributes = True
