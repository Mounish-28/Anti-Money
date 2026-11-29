import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base

class UserRole(str, enum.Enum):
    ADMIN = "Admin"
    AML_ANALYST = "AML Analyst"
    INVESTIGATOR = "Investigator"
    VIEWER = "Viewer"

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), default=UserRole.AML_ANALYST, nullable=False)
    department = Column(String(100), default="Financial Crime Compliance")
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    last_login = Column(DateTime, nullable=True)

    # Relationships
    assigned_alerts = relationship("Alert", back_populates="assignee", foreign_keys="[Alert.assigned_to_id]")
    assigned_cases = relationship("InvestigationCase", back_populates="assignee", foreign_keys="[InvestigationCase.assigned_to_id]")
    case_notes = relationship("CaseNote", back_populates="author")
    audit_logs = relationship("AuditLog", back_populates="user")
    feedback_entries = relationship("AnalystFeedback", back_populates="analyst")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    action = Column(String(100), nullable=False)  # e.g., "LOGIN", "STATUS_CHANGE", "RULE_UPDATE"
    resource_type = Column(String(50), nullable=False)  # "ALERT", "CASE", "RULE", "TRANSACTION"
    resource_id = Column(String(100), nullable=True)
    details = Column(Text, nullable=True)
    ip_address = Column(String(45), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="audit_logs")
