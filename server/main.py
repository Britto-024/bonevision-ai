from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from server.database import engine, Base
from server.routers import auth, scan, report, dashboard, admin, profile, ml_analysis
from server.middleware.rate_limit import limiter
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    os.makedirs("uploads", exist_ok=True)
    os.makedirs("reports", exist_ok=True)
    os.makedirs("weights", exist_ok=True)
    os.makedirs("dataset", exist_ok=True)
    yield


app = FastAPI(
    title="BoneVision AI API",
    description="AI-Powered Bone Fracture Detection System",
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")
app.mount("/reports", StaticFiles(directory="reports"), name="reports")

app.include_router(auth.router,        prefix="/api/auth",  tags=["Authentication"])
app.include_router(scan.router,        prefix="/api",       tags=["Scans"])
app.include_router(report.router,      prefix="/api",       tags=["Reports"])
app.include_router(dashboard.router,   prefix="/api",       tags=["Dashboard"])
app.include_router(admin.router,       prefix="/api/admin", tags=["Admin"])
app.include_router(profile.router,     prefix="/api",       tags=["Profile"])
app.include_router(ml_analysis.router, prefix="/api",       tags=["ML Analysis"])


@app.get("/")
def root():
    return {"message": "BoneVision AI API", "version": "1.0.0"}


@app.get("/health")
def health():
    return {"status": "healthy"}
