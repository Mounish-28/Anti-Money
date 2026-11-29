from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from app.models.investigation import CaseStatus
from app.models.customer import RiskLevel

class CaseNoteCreate(BaseModel):
    note: str
    note_type: Optional[str] = "General Note"

class CaseNoteResponse(BaseModel):
    id: int
    case_id: int
    author_id: int
    author_name: Optional[str] = None
    note: str
    note_type: str
    created_at: datetime

    class Config:
        from_attributes = True

class CaseBase(BaseModel):
    title: str
    summary: str
    customer_id: int
    alert_id: Optional[int] = None
    assigned_to_id: Optional[int] = None
    status: Optional[CaseStatus] = CaseStatus.OPEN
    risk_level: Optional[RiskLevel] = RiskLevel.HIGH
    total_suspicious_amount: Optional[float] = 0.0
    transaction_count: Optional[int] = 0
    evidence_payload: Optional[Dict[str, Any]] = None

class CaseCreate(CaseBase):
    pass

class CaseUpdate(BaseModel):
    title: Optional[str] = None
    summary: Optional[str] = None
    assigned_to_id: Optional[int] = None
    status: Optional[CaseStatus] = None
    risk_level: Optional[RiskLevel] = None
    sar_filing_status: Optional[str] = None
    sar_reference_number: Optional[str] = None

class CaseResponse(CaseBase):
    id: int
    case_id: str
    customer_name: Optional[str] = None
    assignee_name: Optional[str] = None
    sar_filing_status: str
    sar_reference_number: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    notes: List[CaseNoteResponse] = []

    class Config:
        from_attributes = True
