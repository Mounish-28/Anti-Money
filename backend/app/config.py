import os
import tempfile
from pydantic_settings import BaseSettings
from typing import List

default_db_url = f"sqlite:///{os.path.join(tempfile.gettempdir(), 'aml_shield.db')}" if os.getenv("VERCEL") else "sqlite:///./aml_shield.db"

class Settings(BaseSettings):
    PROJECT_NAME: str = "AML Shield — Anti-Money-Laundering Platform"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # Secret keys & Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "aml-production-secret-key-change-in-prod-128471928471")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    
    # Database - Default to SQLite for easy local dev/testing, PostgreSQL for production
    DATABASE_URL: str = os.getenv("DATABASE_URL", default_db_url)
    
    # CORS
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "*"
    ]
    
    # AML Engine Thresholds
    LARGE_TX_THRESHOLD_USD: float = 10000.0
    CRITICAL_TX_THRESHOLD_USD: float = 50000.0
    STRUCTURING_LOWER_USD: float = 8000.0
    STRUCTURING_UPPER_USD: float = 9999.0
    STRUCTURING_COUNT_THRESHOLD: int = 3
    RAPID_VELOCITY_COUNT_THRESHOLD: int = 5
    RAPID_VELOCITY_WINDOW_MINUTES: int = 15
    
    # Risk weights (sums to 1.0)
    RULE_WEIGHT: float = 0.35
    ML_WEIGHT: float = 0.25
    CUSTOMER_PROFILE_WEIGHT: float = 0.15
    NETWORK_WEIGHT: float = 0.15
    GEO_WEIGHT: float = 0.10

    class Config:
        case_sensitive = True
        extra = "ignore"
        env_file = ".env"

settings = Settings()
