# 🦴 BoneVision AI

**AI-Powered Bone Fracture Detection System**  
A production-quality medical AI application combining Deep Learning and traditional Machine Learning for bone fracture analysis from X-ray images.

---

## 📋 Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [ML Pipeline](#ml-pipeline)
- [Features](#features)
- [Installation](#installation)
- [Running Locally](#running-locally)
- [Docker Deployment](#docker-deployment)
- [API Documentation](#api-documentation)
- [Database Schema](#database-schema)
- [Training Your Own Model](#training-your-own-model)
- [Dataset Management](#dataset-management)
- [Project Structure](#project-structure)

---

## Overview

BoneVision AI analyzes X-ray images using a multi-model AI pipeline to:

- Detect the **presence** of a bone fracture (Fracture / No Fracture)
- Classify the **fracture type** (14 classes: Transverse, Oblique, Spiral, Comminuted, etc.)
- Identify the **bone** and anatomical **location**
- Assign a **severity level** (mild / moderate / severe)
- Generate **GradCAM heatmaps** showing where the AI focused
- Produce **downloadable PDF reports** for clinical use
- Display a complete **clinical knowledge base** for each fracture type
- Run **6 traditional ML algorithms** and compare their performance
- Discover **association rules** in patient metadata via Apriori

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18 + TypeScript + Vite + TailwindCSS + Framer Motion |
| **Backend** | FastAPI + Python 3.11 + SQLAlchemy + Pydantic v2 |
| **Database** | PostgreSQL 15 |
| **Cache** | Redis 7 |
| **Deep Learning** | PyTorch + YOLO11 (Ultralytics) + ResNet50 + EfficientNet + DenseNet121 |
| **Traditional ML** | scikit-learn (SVM, Random Forest, KNN, Naive Bayes, Decision Tree, Logistic Regression) |
| **Computer Vision** | OpenCV + GradCAM + Albumentations |
| **PDF Generation** | ReportLab |
| **Auth** | JWT (python-jose) + bcrypt |
| **Deployment** | Docker + Docker Compose |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Client (React)                      │
│  Landing │ Auth │ Dashboard │ Upload │ Result │ ML Lab  │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP/JSON (Axios)
┌──────────────────────▼──────────────────────────────────┐
│                   FastAPI Backend                         │
│  /auth  /scan  /predict  /report  /dashboard  /ml/*     │
│         JWT Middleware │ Rate Limiting                    │
└────────┬──────────────┴──────────────┬──────────────────┘
         │                             │
┌────────▼────────┐          ┌─────────▼──────────────────┐
│   PostgreSQL    │          │       AI/ML Engine           │
│   Users         │          │  ┌─────────────────────┐   │
│   Patients      │          │  │  YOLO11 / ResNet50  │   │
│   Scans         │          │  │  EfficientNet        │   │
│   Predictions   │          │  │  DenseNet121         │   │
│   Reports       │          │  ├─────────────────────┤   │
│   AuditLogs     │          │  │  SVM / RF / KNN     │   │
└─────────────────┘          │  │  NB / DT / LR       │   │
                             │  ├─────────────────────┤   │
┌─────────────────┐          │  │  GradCAM Heatmaps   │   │
│     Redis       │          │  │  Apriori Rules      │   │
│   (optional)    │          │  │  K-Means / Hier.    │   │
└─────────────────┘          │  └─────────────────────┘   │
                             └────────────────────────────┘
```

---

## ML Pipeline

```
X-Ray Image Upload
       │
       ▼
┌─────────────────────────────────────┐
│         Image Preprocessing          │
│  Grayscale → Resize → Denoise       │
│  Histogram EQ → CLAHE               │
│  Edge Detection → Bone Segmentation  │
│  ROI Extraction → Normalization      │
└──────────────┬──────────────────────┘
               │
       ┌───────┴───────┐
       │               │
       ▼               ▼
┌────────────┐  ┌──────────────────────┐
│ Deep Learn │  │   Feature Extraction  │
│ YOLO11 /  │  │  OpenCV HOG features  │
│ ResNet50  │  │  Statistical moments  │
│ EfficientN│  │  Gradient features    │
│ DenseNet  │  │  Edge density / hist  │
└─────┬──────┘  └──────────┬───────────┘
      │                    │
      ▼                    ▼
┌─────────────┐   ┌────────────────────┐
│ Prediction  │   │   ML Algorithms    │
│ Fracture    │   │  SVM │ RF │ KNN    │
│ Type        │   │  NB  │ DT │ LR    │
│ Confidence  │   │  Rule-Based       │
│ BBox        │   └────────┬───────────┘
└──────┬──────┘            │
       │                   ▼
       │          ┌────────────────────┐
       │          │   Comparison Table  │
       │          │  Accuracy / F1 /   │
       │          │  ROC AUC / Conf.   │
       │          │  Matrix            │
       │          └────────────────────┘
       │
       ▼
┌─────────────────────────────────────┐
│            GradCAM Heatmap           │
│      Annotated Image Overlay         │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│         Knowledge Base Lookup        │
│  Definition │ Causes │ Symptoms     │
│  Treatment │ Medicines │ Recovery   │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│         PDF Report Generation        │
│  Patient Info │ Images │ Findings   │
│  Recommendations │ Disclaimer       │
└─────────────────────────────────────┘
```

---

## Features

### 🏥 Clinical Features
- **14-class fracture type classification** (Normal, Transverse, Oblique, Spiral, Comminuted, Greenstick, Stress, Hairline, Compression, Avulsion, Segmental, Impacted, Open/Compound, Closed/Simple)
- **GradCAM heatmaps** — visual AI explainability overlay
- **Bounding box annotations** on detected fracture regions
- **Severity assessment** (mild / moderate / severe)
- **Clinical knowledge base** for every fracture type: definition, causes, symptoms, risk factors, complications, diagnostic tests, treatment, medicines (educational), physiotherapy, recovery timeline, do's & don'ts, prevention tips
- **Downloadable professional PDF reports** with patient details, annotated images, and clinical notes

### 🤖 AI/ML Features
- **Deep learning inference** (YOLO11 if weights provided, else realistic demo mode)
- **Transfer learning** support (ResNet50, EfficientNet, DenseNet121)
- **6 traditional ML algorithms** with full evaluation: SVM, Random Forest, KNN, Naive Bayes, Decision Tree, Logistic Regression
- **Rule-based classifier** using radiological heuristics
- **K-Means + Hierarchical clustering** with silhouette scoring
- **Apriori association rules** on patient metadata (NOT on images — clinically correct usage)
- **Complete model comparison table**: Accuracy, Precision, Recall, F1, Sensitivity, Specificity, ROC AUC, train/inference time
- **Confusion matrices** for each model
- **Interactive preprocessing visualization**: 10-step pipeline shown as images

### 💻 Application Features
- **JWT authentication** with secure password hashing (bcrypt)
- **Role-based access control** (user / doctor / admin)
- **Full CRUD** for scans, patients, reports
- **Drag-and-drop upload** with image preview and progress animation
- **Dark mode** toggle
- **Responsive design** (desktop, tablet, mobile)
- **Audit logging** for all user actions
- **Admin panel**: user management, role assignment, analytics, audit logs
- **Docker Compose** for one-command deployment

---

## Installation

### Prerequisites

- Python 3.11+
- Node.js 18+
- PostgreSQL 15+
- (Optional) CUDA GPU for fast inference

### Backend Setup

```bash
# Clone the repository
git clone https://github.com/your-org/bonevision-ai.git
cd bonevision-ai

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate       # macOS/Linux
# venv\Scripts\activate        # Windows

# Install Python dependencies
pip install -r server/requirements.txt

# Set environment variables
cp .env.example .env
# Edit .env with your PostgreSQL credentials and secret key
```

### Frontend Setup

```bash
cd client
npm install
```

### Database Setup

```bash
# Create PostgreSQL database
createdb bonevision

# Tables are auto-created on first backend start
```

---

## Running Locally

### Option 1: Manual (Development)

```bash
# Terminal 1 — Backend
cd /path/to/bonevision-ai
source venv/bin/activate
uvicorn server.main:app --reload --port 8000

# Terminal 2 — Frontend
cd client
npm run dev
```

Then open: http://localhost:5173

### Option 2: Docker Compose (Recommended)

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs (Swagger): http://localhost:8000/docs
- API Docs (ReDoc): http://localhost:8000/redoc

---

## Docker Deployment

```bash
# Production build
docker compose -f docker-compose.yml up -d

# View logs
docker compose logs -f backend

# Stop
docker compose down
```

---

## API Documentation

All endpoints require `Authorization: Bearer <token>` except `/api/auth/*`.

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login and get JWT token |
| GET  | `/api/auth/me` | Get current user profile |

### Scans

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload X-ray image (multipart/form-data) |
| POST | `/api/predict/{scan_id}` | Run AI inference on uploaded scan |
| GET  | `/api/scan/{scan_id}` | Get scan details with prediction |
| GET  | `/api/history` | Get all user scans |
| DELETE | `/api/history/{scan_id}` | Delete a scan |

### Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/report` | Generate PDF report |
| GET  | `/api/report/{id}/download` | Download PDF report |

### ML Analysis

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/ml/comparison` | Run all ML algorithms and compare |
| POST | `/api/ml/preprocess` | Show preprocessing steps for image |
| POST | `/api/ml/features` | Extract features from image |
| GET  | `/api/ml/apriori` | Apriori rules on patient metadata |
| POST | `/api/ml/rule-based` | Rule-based classification of image |
| DELETE | `/api/ml/cache` | Clear ML results cache |

### Dashboard & Profile

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/dashboard` | User dashboard statistics |
| GET  | `/api/profile` | Get profile |
| PUT  | `/api/profile` | Update profile |
| POST | `/api/profile/change-password` | Change password |

### Admin

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET  | `/api/admin/users` | List all users |
| PUT  | `/api/admin/users/{id}/role` | Change user role |
| DELETE | `/api/admin/users/{id}` | Deactivate user |
| GET  | `/api/admin/logs` | Audit logs |
| GET  | `/api/admin/analytics` | System analytics |

---

## Database Schema

```
Users
├── id (PK)
├── email (unique)
├── full_name
├── hashed_password
├── role (user/doctor/admin)
├── avatar_url
├── is_active
├── created_at / updated_at

Patients
├── id (PK)
├── name
├── age
├── gender
├── patient_id (unique)
├── created_at

Scans
├── id (PK)
├── user_id (FK → Users)
├── patient_id (FK → Patients, nullable)
├── image_path
├── annotated_image_path
├── heatmap_path
├── original_filename
├── file_size
├── status (pending/processing/done/failed)
├── created_at

Predictions
├── id (PK)
├── scan_id (FK → Scans, 1:1)
├── result (Fracture/No Fracture/fracture type)
├── confidence (float)
├── bone_type
├── location
├── bbox (JSON array [x1,y1,x2,y2])
├── ai_explanation (text)
├── severity (mild/moderate/severe)
├── recommendations (text)
├── created_at

Reports
├── id (PK)
├── scan_id (FK → Scans, 1:1)
├── user_id (FK → Users)
├── report_path
├── doctor_notes
├── created_at

AuditLogs
├── id (PK)
├── user_id (FK → Users, nullable)
├── action
├── resource
├── resource_id
├── ip_address
├── user_agent
├── created_at
```

---

## Training Your Own Model

### Deep Learning Training

```bash
# Create dataset structure
python ai/dataset_manager.py create-structure --data-dir dataset/

# Place your X-ray images in dataset/{class_name}/ directories
# Then run training:

python ai/train.py \
  --model resnet50 \
  --epochs 50 \
  --batch-size 32 \
  --lr 1e-4 \
  --data-dir dataset/ \
  --weights-dir weights/

# Available models: resnet50, efficientnet, densenet121

# After training, best.pt is saved to weights/
# The inference engine auto-loads it on startup
```

### YOLO11 Fine-tuning

```bash
# Install ultralytics
pip install ultralytics

# Fine-tune YOLO11 on your fracture dataset (YOLO format)
yolo classify train \
  model=yolo11n-cls.pt \
  data=dataset/ \
  epochs=50 \
  imgsz=224 \
  batch=32 \
  project=weights \
  name=bonevision

# Copy best weights
cp weights/bonevision/weights/best.pt weights/best.pt
```

### ML Pipeline Training

```bash
# Run full ML pipeline (trains 6 algorithms on your features)
python -c "from ai.ml_pipeline import run_full_ml_pipeline; run_full_ml_pipeline()"
```

---

## Dataset Management

```bash
# View dataset statistics
python ai/dataset_manager.py stats --data-dir dataset/

# Split dataset (70/15/15)
python ai/dataset_manager.py split --data-dir dataset/

# Augment dataset (5x per image)
python ai/dataset_manager.py augment \
  --data-dir dataset/ \
  --output-dir dataset_augmented/ \
  --aug-count 5
```

---

## Project Structure

```
bonevision-ai/
├── client/                    # React frontend
│   ├── src/
│   │   ├── pages/             # All page components
│   │   │   ├── LandingPage.tsx
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   ├── DashboardPage.tsx
│   │   │   ├── UploadPage.tsx
│   │   │   ├── ResultPage.tsx
│   │   │   ├── HistoryPage.tsx
│   │   │   ├── MLAnalysisPage.tsx
│   │   │   ├── ProfilePage.tsx
│   │   │   └── AdminPage.tsx
│   │   ├── components/
│   │   │   └── layout/Layout.tsx
│   │   ├── store/auth.ts      # Zustand state management
│   │   ├── utils/
│   │   │   ├── api.ts         # Axios client
│   │   │   └── knowledgeBase.ts  # 14-fracture clinical KB
│   │   └── types/index.ts
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
├── server/                    # FastAPI backend
│   ├── main.py               # App entry point
│   ├── database.py           # SQLAlchemy setup
│   ├── models.py             # ORM models
│   ├── schemas.py            # Pydantic schemas
│   ├── auth.py               # JWT authentication
│   ├── routers/
│   │   ├── auth.py
│   │   ├── scan.py
│   │   ├── report.py
│   │   ├── dashboard.py
│   │   ├── profile.py
│   │   ├── admin.py
│   │   └── ml_analysis.py
│   ├── services/
│   │   └── pdf_service.py    # ReportLab PDF generation
│   ├── middleware/
│   │   └── rate_limit.py
│   └── requirements.txt
│
├── ai/                        # AI/ML engine
│   ├── inference.py          # Main inference (YOLO/PyTorch/demo)
│   ├── ml_pipeline.py        # Complete ML pipeline
│   ├── train.py              # Deep learning training script
│   └── dataset_manager.py    # Dataset utilities
│
├── weights/                   # Model weights (place best.pt here)
├── uploads/                   # Uploaded X-ray images
├── reports/                   # Generated PDF reports
├── dataset/                   # Training data (14 class folders)
├── docker-compose.yml
└── README.md
```

---

## Security

- **JWT tokens** with 24-hour expiry
- **bcrypt** password hashing (cost factor 12)
- **Rate limiting**: 5/min on register, 10/min on login, 20/min on upload
- **Input validation**: Pydantic schemas on all endpoints
- **File validation**: MIME type + size check (max 20MB)
- **SQL injection prevention**: SQLAlchemy ORM parameterized queries
- **XSS prevention**: React's JSX auto-escaping
- **CORS**: Configured for specific origins only
- **Audit logging**: All upload/predict/delete actions logged with IP

---

## Medical Disclaimer

BoneVision AI is designed as a **clinical decision support tool** and is NOT intended to replace the judgment of qualified medical professionals. All AI-generated findings must be reviewed and verified by a licensed radiologist or physician before clinical use. This software is for educational and research purposes.

---

## License

MIT License — see LICENSE file for details.
