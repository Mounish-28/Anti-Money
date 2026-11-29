from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from app.models.alert import AlertStatus, AlertSeverity, FeedbackDisposition

class AlertBase(BaseModel):
    transaction_id: Optional[int] = None
    customer_id: int
    alert_type: str
    description: str
    severity: AlertSeverity
    risk_score: float

class AlertCreate(AlertBase):
    pass

class AnalystFeedbackCreate(BaseModel):
    disposition: FeedbackDisposition
    comments: Optional[str] = None
    override_reason: Optional[str] = None

class AnalystFeedbackResponse(BaseModel):
    id: int
    alert_id: int
    analyst_id: int
    analyst_name: Optional[str] = None
    disposition: FeedbackDisposition
    comments: Optional[str] = None
    override_reason: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class AlertResponse(AlertBase):
    id: int
    alert_id: str
    status: AlertStatus
    assigned_to_id: Optional[int] = None
    assignee_name: Optional[str] = None
    customer_name: Optional[str] = None
    evidence_summary: Optional[Dict[str, Any]] = None
    created_at: datetime
    updated_at: datetime
    feedbacks: List[AnalystFeedbackResponse] = []

    class Config:
        from_attributes = True

class AlertStatusUpdate(BaseModel):
    status: AlertStatus
    assigned_to_id: Optional[int] = None
    notes: Optional[str] = None
