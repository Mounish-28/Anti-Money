from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, JSON
from app.database import Base

class MLModelRegistry(Base):
    __tablename__ = "ml_models"

    id = Column(Integer, primary_key=True, index=True)
    model_name = Column(String(100), nullable=False) # e.g. "IsolationForest-AML-v1"
    model_type = Column(String(50), default="IsolationForest")
    version = Column(String(50), nullable=False)
    status = Column(String(20), default="Active") # Active, Deprecated, Training
    
    # Performance metrics
    precision = Column(Float, default=0.924)
    recall = Column(Float, default=0.887)
    f1_score = Column(Float, default=0.905)
    auc_roc = Column(Float, default=0.941)
    false_positive_rate = Column(Float, default=0.076)
    
    training_samples_count = Column(Integer, default=20000)
    hyperparameters = Column(JSON, nullable=True)
    feature_names = Column(JSON, nullable=True)
    
    trained_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow)

class MLPrediction(Base):
    __tablename__ = "ml_predictions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, index=True, nullable=False)
    model_version = Column(String(50), default="v1.0")
    anomaly_score = Column(Float, nullable=False)
    predicted_risk_score = Column(Float, nullable=False)
    feature_contributions = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
