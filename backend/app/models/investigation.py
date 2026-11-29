import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Enum, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.customer import RiskLevel

class CaseStatus(str, enum.Enum):
    OPEN = "Open"
    UNDER_INVESTIGATION = "Under Investigation"
    ESCALATED = "Escalated"
    CONFIRMED_SUSPICIOUS = "Confirmed Suspicious"
    CLOSED = "Closed"
    FALSE_POSITIVE = "False Positive"

class InvestigationCase(Base):
    __tablename__ = "investigations"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. "CASE-2026-081"
    title = Column(String(255), nullable=False)
    summary = Column(Text, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    alert_id = Column(Integer, ForeignKey("alerts.id"), nullable=True, index=True)
    
    assigned_to_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    status = Column(Enum(CaseStatus), default=CaseStatus.OPEN, index=True)
    risk_level = Column(Enum(RiskLevel), default=RiskLevel.HIGH, index=True)
    
    total_suspicious_amount = Column(Float, default=0.0)
    transaction_count = Column(Integer, default=0)
    
    # Evidence Dossier (stored as structured JSON)
    evidence_payload = Column(JSON, nullable=True) # transaction IDs, rule violations, XAI explanations, network nodes
    sar_filing_status = Column(String(50), default="Not Filed") # Not Filed, Draft, Ready, Filed
    sar_reference_number = Column(String(100), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    customer = relationship("Customer", back_populates="investigations")
    alert = relationship("Alert", back_populates="case")
    assignee = relationship("User", back_populates="assigned_cases", foreign_keys=[assigned_to_id])
    notes = relationship("CaseNote", back_populates="case", cascade="all, delete-orphan")

class CaseNote(Base):
    __tablename__ = "investigation_notes"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("investigations.id"), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    note = Column(Text, nullable=False)
    note_type = Column(String(50), default="General Note") # General Note, Evidence, Audit, SAR Note
    created_at = Column(DateTime, default=datetime.utcnow)

    case = relationship("InvestigationCase", back_populates="notes")
    author = relationship("User", back_populates="case_notes")
