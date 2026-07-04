"""
BoneVision AI — Database Seeder
Creates demo users, patients, scans, and predictions for development.
Run: python seed.py
"""
import os
import sys
import random
from datetime import datetime, timedelta
from pathlib import Path

# Allow imports from project root
sys.path.insert(0, str(Path(__file__).parent))
os.environ.setdefault("DATABASE_URL", "sqlite:///./bonevision.db")

from server.database import SessionLocal, engine, Base
from server import models
from server.auth import hash_password

FRACTURE_TYPES = [
    "Normal Bone", "Transverse Fracture", "Oblique Fracture",
    "Spiral Fracture", "Comminuted Fracture", "Greenstick Fracture",
    "Stress Fracture", "Hairline Fracture", "Compression Fracture",
    "Avulsion Fracture", "Segmental Fracture", "Impacted Fracture",
    "Open (Compound) Fracture", "Closed (Simple) Fracture",
]

BONES = ["Radius", "Ulna", "Humerus", "Femur", "Tibia", "Fibula",
         "Clavicle", "Vertebra", "Metacarpal", "Phalanx"]

PATIENTS = [
    {"name": "Alice Johnson",     "age": 34, "gender": "Female"},
    {"name": "Robert Martinez",   "age": 57, "gender": "Male"},
    {"name": "Emma Wilson",       "age": 12, "gender": "Female"},
    {"name": "James Chen",        "age": 45, "gender": "Male"},
    {"name": "Sarah Thompson",    "age": 28, "gender": "Female"},
    {"name": "Michael Brown",     "age": 67, "gender": "Male"},
    {"name": "Priya Patel",       "age": 41, "gender": "Female"},
    {"name": "David Kim",         "age": 23, "gender": "Male"},
    {"name": "Linda Garcia",      "age": 55, "gender": "Female"},
    {"name": "Thomas Anderson",   "age": 38, "gender": "Male"},
]

EXPLANATIONS = {
    True: (
        "The AI model identified a cortical discontinuity consistent with a fracture. "
        "The bone density pattern and trabecular disruption indicate a break in bone structure. "
        "Immediate orthopedic evaluation is strongly recommended."
    ),
    False: (
        "No cortical discontinuity or trabecular disruption was detected. "
        "Bone density and alignment appear within normal limits for the imaging modality used."
    ),
}


def seed():
    print("🌱 Seeding BoneVision AI database...")
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # ── Users ──────────────────────────────────────────────────────────
        existing = db.query(models.User).filter(models.User.email == "admin@demo.com").first()
        if existing:
            print("  ℹ️  Already seeded. Skipping.")
            return

        admin = models.User(
            email="admin@demo.com",
            full_name="Dr. Admin User",
            hashed_password=hash_password("password123"),
            role="admin",
            is_active=True,
        )
        doctor = models.User(
            email="doctor@demo.com",
            full_name="Dr. Sarah Chen",
            hashed_password=hash_password("password123"),
            role="doctor",
            is_active=True,
        )
        user = models.User(
            email="user@demo.com",
            full_name="John Demo",
            hashed_password=hash_password("password123"),
            role="user",
            is_active=True,
        )
        db.add_all([admin, doctor, user])
        db.flush()
        print(f"  ✅ Created users: admin@demo.com, doctor@demo.com, user@demo.com (password: password123)")

        # ── Patients ───────────────────────────────────────────────────────
        patient_objs = []
        for i, p in enumerate(PATIENTS):
            pat = models.Patient(
                name=p["name"],
                age=p["age"],
                gender=p["gender"],
                patient_id=f"PT-{1000 + i}",
            )
            db.add(pat)
            patient_objs.append(pat)
        db.flush()
        print(f"  ✅ Created {len(patient_objs)} patients")

        # ── Scans & Predictions ────────────────────────────────────────────
        scan_count = 0
        for i in range(20):
            owner = random.choice([admin, doctor, user])
            patient = random.choice(patient_objs)
            is_fracture = random.random() > 0.4
            fracture_type = random.choice(FRACTURE_TYPES[1:]) if is_fracture else "Normal Bone"
            bone = random.choice(BONES)
            confidence = random.uniform(88, 99.5)
            severity = random.choice(["mild", "moderate", "severe"]) if is_fracture else None

            scan = models.Scan(
                user_id=owner.id,
                patient_id=patient.id,
                image_path=f"uploads/demo_scan_{i+1}.jpg",
                annotated_image_path=f"uploads/demo_annotated_{i+1}.jpg" if is_fracture else None,
                heatmap_path=f"uploads/demo_heatmap_{i+1}.jpg",
                original_filename=f"xray_{i+1}.jpg",
                file_size=random.randint(200_000, 2_000_000),
                status="done",
                created_at=datetime.utcnow() - timedelta(days=random.randint(0, 60)),
            )
            db.add(scan)
            db.flush()

            result = fracture_type if is_fracture else "No Fracture"
            pred = models.Prediction(
                scan_id=scan.id,
                result=result,
                confidence=round(confidence, 2),
                bone_type=bone,
                location=f"{'Distal' if random.random() > 0.5 else 'Mid'} {bone}",
                bbox=[120, 200, 350, 420] if is_fracture else None,
                ai_explanation=EXPLANATIONS[is_fracture],
                severity=severity,
                recommendations=(
                    "1. Immobilize the affected limb.\n"
                    "2. Refer to orthopedic specialist.\n"
                    "3. Follow-up imaging in 4-6 weeks."
                    if is_fracture else
                    "1. Monitor symptoms.\n2. Rest and analgesics as required.\n3. Follow up if symptoms worsen."
                ),
            )
            db.add(pred)
            scan_count += 1

        db.commit()
        print(f"  ✅ Created {scan_count} demo scans with predictions")

        # ── Audit Logs ─────────────────────────────────────────────────────
        for i in range(10):
            log = models.AuditLog(
                user_id=random.choice([admin.id, doctor.id, user.id]),
                action=random.choice(["upload", "predict", "report"]),
                resource="scan",
                resource_id=random.randint(1, scan_count),
                ip_address=f"192.168.1.{random.randint(1, 254)}",
                user_agent="Mozilla/5.0 (Demo Seed)",
                created_at=datetime.utcnow() - timedelta(hours=random.randint(0, 48)),
            )
            db.add(log)
        db.commit()
        print("  ✅ Created 10 audit log entries")

        print("\n🎉 Database seeded successfully!")
        print("\nDemo credentials:")
        print("  Admin:  admin@demo.com  / password123")
        print("  Doctor: doctor@demo.com / password123")
        print("  User:   user@demo.com   / password123")

    except Exception as e:
        db.rollback()
        print(f"❌ Seeding failed: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed()
