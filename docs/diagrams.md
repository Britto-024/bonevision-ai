# BoneVision AI — System Diagrams

## ER Diagram

```mermaid
erDiagram
    USERS {
        int id PK
        string email UK
        string full_name
        string hashed_password
        string role
        string avatar_url
        bool is_active
        datetime created_at
        datetime updated_at
    }

    PATIENTS {
        int id PK
        string name
        int age
        string gender
        string patient_id UK
        datetime created_at
    }

    SCANS {
        int id PK
        int user_id FK
        int patient_id FK
        string image_path
        string annotated_image_path
        string heatmap_path
        string original_filename
        int file_size
        string status
        datetime created_at
    }

    PREDICTIONS {
        int id PK
        int scan_id FK
        string result
        float confidence
        string bone_type
        string location
        json bbox
        text ai_explanation
        string severity
        text recommendations
        datetime created_at
    }

    REPORTS {
        int id PK
        int scan_id FK
        int user_id FK
        string report_path
        text doctor_notes
        datetime created_at
    }

    AUDIT_LOGS {
        int id PK
        int user_id FK
        string action
        string resource
        int resource_id
        string ip_address
        string user_agent
        datetime created_at
    }

    USERS ||--o{ SCANS : "creates"
    USERS ||--o{ REPORTS : "generates"
    USERS ||--o{ AUDIT_LOGS : "recorded_in"
    PATIENTS ||--o{ SCANS : "associated_with"
    SCANS ||--|| PREDICTIONS : "has"
    SCANS ||--o| REPORTS : "generates"
```

---

## Use Case Diagram

```mermaid
flowchart LR
    subgraph Actors
        U[👤 User/Doctor]
        A[👑 Admin]
        AI[🤖 AI Engine]
    end

    subgraph BoneVision System
        UC1[Register / Login]
        UC2[Upload X-Ray]
        UC3[View AI Prediction]
        UC4[View Heatmap & Annotations]
        UC5[Browse Knowledge Base]
        UC6[View Treatment Module]
        UC7[Download PDF Report]
        UC8[Browse Scan History]
        UC9[Run ML Comparison]
        UC10[View Apriori Rules]
        UC11[Manage Profile]
        UC12[Admin: Manage Users]
        UC13[Admin: View Audit Logs]
        UC14[Admin: Analytics]
        UC15[Preprocess Image]
    end

    U --> UC1
    U --> UC2
    U --> UC3
    U --> UC4
    U --> UC5
    U --> UC6
    U --> UC7
    U --> UC8
    U --> UC9
    U --> UC10
    U --> UC11
    A --> UC12
    A --> UC13
    A --> UC14
    UC2 --> AI
    AI --> UC3
    AI --> UC4
    AI --> UC15
```

---

## Activity Diagram — X-Ray Analysis Flow

```mermaid
flowchart TD
    Start([Start]) --> Upload[Upload X-Ray Image]
    Upload --> Validate{Valid image?\nJPEG/PNG/TIFF\n≤ 20MB}
    Validate -- No --> Error[Show Error Message]
    Error --> Upload
    Validate -- Yes --> SaveFile[Save to uploads/]
    SaveFile --> CreateScan[Create Scan Record\nstatus=pending]
    CreateScan --> EnterPatient{Enter Patient\nInfo?}
    EnterPatient -- Yes --> SavePatient[Save Patient Record]
    EnterPatient -- No --> RunAI
    SavePatient --> RunAI[Run AI Inference]
    RunAI --> Preprocess[Image Preprocessing\nGrayscale→CLAHE→Normalize]
    Preprocess --> ModelInfer[Model Inference\nYOLO11 / ResNet50 / Demo]
    ModelInfer --> GenHeatmap[Generate GradCAM Heatmap]
    GenHeatmap --> GenAnnot[Draw Bounding Box Annotation]
    GenAnnot --> SavePred[Save Prediction to DB\nresult, confidence, bbox, severity]
    SavePred --> UpdateScan[Update Scan status=done]
    UpdateScan --> ShowResult[Display Results Page]
    ShowResult --> KnowledgeBase[Load Fracture Knowledge Base]
    KnowledgeBase --> ShowTabs[Show Tabs:\nResults | Heatmap | Knowledge | Treatment]
    ShowTabs --> GenReport{Generate\nPDF Report?}
    GenReport -- Yes --> BuildPDF[Build ReportLab PDF\nPatient + Images + Findings]
    BuildPDF --> SaveReport[Save to reports/]
    SaveReport --> Download[User Downloads PDF]
    GenReport -- No --> End([End])
    Download --> End
```

---

## Sequence Diagram — Upload & Predict

```mermaid
sequenceDiagram
    actor User
    participant Frontend as React Frontend
    participant API as FastAPI Backend
    participant Auth as JWT Auth
    participant DB as PostgreSQL
    participant AI as AI Engine
    participant FS as File System

    User->>Frontend: Upload X-ray + patient info
    Frontend->>API: POST /api/upload (multipart)
    API->>Auth: Validate JWT token
    Auth-->>API: User ID confirmed
    API->>API: Validate file type + size
    API->>FS: Save image to uploads/
    API->>DB: INSERT Scan (status=pending)
    API->>DB: INSERT Patient (optional)
    API-->>Frontend: {scan_id, status}

    Frontend->>API: POST /api/predict/{scan_id}
    API->>DB: UPDATE Scan status=processing
    API->>AI: predict_fracture(image_path)
    AI->>AI: preprocess_image()
    AI->>AI: model_inference()
    AI->>AI: generate_heatmap()
    AI->>AI: draw_annotation()
    AI-->>API: {result, confidence, bbox, heatmap_path}
    API->>DB: INSERT Prediction
    API->>DB: UPDATE Scan (annotated_path, heatmap_path, status=done)
    API-->>Frontend: Full Scan object with Prediction

    Frontend->>User: Display Results Page
    User->>Frontend: Click "Generate Report"
    Frontend->>API: POST /api/report {scan_id, doctor_notes}
    API->>AI: build_report() via ReportLab
    AI-->>API: PDF file path
    API->>DB: INSERT Report
    API-->>Frontend: {report_id}
    Frontend->>API: GET /api/report/{id}/download
    API-->>Frontend: PDF binary stream
    Frontend->>User: Download PDF
```

---

## ML Pipeline Diagram

```mermaid
flowchart TD
    subgraph Input
        IMG[X-Ray Image]
        META[Patient Metadata\nage, gender, accident,\nbone, treatment]
    end

    subgraph Preprocessing
        P1[Grayscale]
        P2[Resize 224×224]
        P3[Gaussian Blur]
        P4[Median Filter]
        P5[CLAHE]
        P6[Edge Detection Canny]
        P7[Bone Segmentation Otsu]
        P8[ROI Extraction]
        P9[Normalize 0-1]
        P1-->P2-->P3-->P4-->P5-->P6-->P7-->P8-->P9
    end

    subgraph FeatureExtraction
        FE1[OpenCV Features\n42-dim vector\nHOG + Stats + Hist]
        FE2[Deep CNN Features\nResNet50 2048-dim]
        FE3[EfficientNet Features\n1280-dim]
    end

    subgraph DeepLearning
        DL1[YOLO11 Detection]
        DL2[ResNet50 Classification]
        DL3[EfficientNet-B0]
        DL4[DenseNet121]
        DL5[GradCAM Heatmap]
    end

    subgraph TraditionalML
        ML1[SVM RBF kernel]
        ML2[Random Forest 100 trees]
        ML3[KNN k=5]
        ML4[Naive Bayes]
        ML5[Decision Tree]
        ML6[Logistic Regression]
        ML7[Rule-Based Classifier]
    end

    subgraph Clustering
        CL1[K-Means N=14]
        CL2[Hierarchical Ward]
    end

    subgraph AssociationRules
        AP1[Apriori on Metadata\nmin_support=0.1\nmin_confidence=0.5]
        AP2[Rules: IF age=Senior\nTHEN fracture=Compression]
    end

    subgraph Evaluation
        EV1[Confusion Matrix]
        EV2[Accuracy / Precision\nRecall / F1]
        EV3[Sensitivity / Specificity]
        EV4[ROC AUC]
        EV5[Model Comparison Table]
    end

    IMG --> Preprocessing
    Preprocessing --> FeatureExtraction
    Preprocessing --> DeepLearning
    FeatureExtraction --> TraditionalML
    FeatureExtraction --> Clustering
    META --> AssociationRules
    AssociationRules --> AP2
    TraditionalML --> Evaluation
    DeepLearning --> DL5
    Evaluation --> EV5
```

---

## Architecture Diagram

```mermaid
graph TB
    subgraph Client["🖥️ Client Layer (React + Vite)"]
        LP[Landing Page]
        AUTH[Auth Pages]
        DASH[Dashboard]
        UPL[Upload Page]
        RES[Result Page]
        HIST[History]
        ML[ML Analysis Lab]
        PROF[Profile]
        ADMIN[Admin Panel]
    end

    subgraph API["⚡ API Layer (FastAPI)"]
        R_AUTH[/auth router]
        R_SCAN[/scan router]
        R_REP[/report router]
        R_DASH[/dashboard router]
        R_ML[/ml router]
        R_ADM[/admin router]
        MW[JWT Middleware\nRate Limiter\nCORS]
    end

    subgraph AI_ENG["🤖 AI/ML Engine"]
        INF[Inference Engine\nYOLO11/PyTorch/Demo]
        PREP[Preprocessor\nOpenCV Pipeline]
        FEAT[Feature Extractor\nOpenCV + Deep CNN]
        ML_PIPE[ML Pipeline\n6 Algorithms]
        GCAM[GradCAM\nHeatmap Generator]
        APR[Apriori\nAssociation Rules]
        CLUST[Clustering\nK-Means + Hierarchical]
    end

    subgraph Storage["💾 Storage Layer"]
        PG[(PostgreSQL\nUsers/Scans/Predictions)]
        FS[File System\nuploads/ reports/]
        WTS[Model Weights\nweights/best.pt]
        REDIS[(Redis\nCache)]
    end

    Client <-->|Axios HTTP/JSON| API
    API <--> MW
    API --> AI_ENG
    API <--> Storage
    AI_ENG --> FEAT
    AI_ENG --> INF
    INF --> GCAM
    ML_PIPE --> APR
    ML_PIPE --> CLUST
```
