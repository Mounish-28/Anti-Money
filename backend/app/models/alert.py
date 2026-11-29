import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Enum, ForeignKey, Text, JSON, Boolean
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.customer import RiskLevel

class AlertStatus(str, enum.Enum):
    NEW = "New"
    INVESTIGATING = "Investigating"
    ESCALATED = "Escalated"
    RESOLVED = "Resolved"
    FALSE_POSITIVE = "False Positive"

class AlertSeverity(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"

class FeedbackDisposition(str, enum.Enum):
    TRUE_POSITIVE = "True Positive"
    FALSE_POSITIVE = "False Positive"
    NEEDS_INVESTIGATION = "Needs Investigation"
    CONFIRMED_SUSPICIOUS = "Confirmed Suspicious"

class AlertRule(Base):
    __tablename__ = "alert_rules"

    id = Column(Integer, primary_key=True, index=True)
    rule_code = Column(String(50), unique=True, index=True, nullable=False) # e.g. "RULE_LARGE_TX"
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(100), default="Threshold") # Threshold, Velocity, Geography, Topology, Structuring
    severity = Column(Enum(AlertSeverity), default=AlertSeverity.HIGH, nullable=False)
    weight = Column(Float, default=25.0) # contribution score
    is_active = Column(Boolean, default=True)
    parameters = Column(JSON, default={}) # threshold amounts, window mins, etc.
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. "ALT-1082"
    transaction_id = Column(Integer, ForeignKey("transactions.id"), nullable=True, index=True)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    
    alert_type = Column(String(100), nullable=False) # e.g. "Rapid Layering & Smurfing"
    description = Column(Text, nullable=False)
    severity = Column(Enum(AlertSeverity), default=AlertSeverity.HIGH, index=True)
    risk_score = Column(Float, nullable=False, index=True)
    status = Column(Enum(AlertStatus), default=AlertStatus.NEW, index=True)
    
    assigned_to_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    
    # Evidence snapshot
    evidence_summary = Column(JSON, nullable=True) # violations, patterns, metrics
    
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    transaction = relationship("Transaction", back_populates="alerts")
    customer = relationship("Customer", back_populates="alerts")
    assignee = relationship("User", back_populates="assigned_alerts", foreign_keys=[assigned_to_id])
    feedbacks = relationship("AnalystFeedback", back_populates="alert", cascade="all, delete-orphan")
    case = relationship("InvestigationCase", back_populates="alert", uselist=False)

class AnalystFeedback(Base):
    __tablename__ = "analyst_feedback"

    id = Column(Integer, primary_key=True, index=True)
    alert_id = Column(Integer, ForeignKey("alerts.id"), nullable=False, index=True)
    analyst_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    disposition = Column(Enum(FeedbackDisposition), nullable=False)
    comments = Column(Text, nullable=True)
    override_reason = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    alert = relationship("Alert", back_populates="feedbacks")
    analyst = relationship("User", back_populates="feedback_entries")
