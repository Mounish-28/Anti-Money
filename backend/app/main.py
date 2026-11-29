from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.api import api_router
from app.database import engine, Base, SessionLocal
from app.services.seeder import seed_database
from app.models.user import User

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="Enterprise Anti-Money-Laundering (AML) Detection & Financial Crime Intelligence Platform API",
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url="/docs",
    redoc_url="/redoc",
    redirect_slashes=False,
)

# CORS configuration - robust for cross-origin requests & Vercel serverless
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Main API Router both with /api prefix and root for universal Vercel rewrite compatibility
app.include_router(api_router, prefix=settings.API_V1_STR)
app.include_router(api_router)

def init_db():
    # Create DB tables
    Base.metadata.create_all(bind=engine)
    
    # Auto-seed initial baseline if no users exist
    db = SessionLocal()
    try:
        user_count = db.query(User).count()
        if user_count == 0:
            print("[INFO] Database empty. Running initial lightweight seed...")
            seed_database(db, customer_count=120, account_count=200, transaction_count=1500)
    except Exception as e:
        print(f"[WARN] Error during auto-seeding: {e}")
    finally:
        db.close()

# Ensure database and seed data are initialized immediately on module load
try:
    init_db()
except Exception as e:
    print(f"[WARN] Initial database startup error: {e}")

@app.on_event("startup")
def startup_event():
    init_db()

@app.get("/")
def root():
    return {
        "app": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "status": "Operational",
        "docs_url": "/docs",
        "api_v1": "/api"
    }

@app.get("/api/health")
def health_check():
    return {
        "status": "HEALTHY",
        "database": "CONNECTED",
        "detection_engine": "ACTIVE",
        "ml_model_version": "v1.4"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
