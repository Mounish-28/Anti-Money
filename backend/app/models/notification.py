import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base

class NotificationType(str, enum.Enum):
    ALERT = "ALERT"
    CASE = "CASE"
    SYSTEM = "SYSTEM"
    RULE = "RULE"
    SECURITY = "SECURITY"

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True) # None means broadcast to all users
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    notification_type = Column(Enum(NotificationType), default=NotificationType.ALERT, nullable=False, index=True)
    link = Column(String(255), nullable=True) # e.g. "/alerts/10" or "/investigations/2"
    is_read = Column(Boolean, default=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User")
