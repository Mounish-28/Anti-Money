from typing import Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel
from app.models.alert import AlertSeverity

class RuleBase(BaseModel):
    rule_code: str
    name: str
    description: str
    category: Optional[str] = "Threshold"
    severity: Optional[AlertSeverity] = AlertSeverity.HIGH
    weight: Optional[float] = 25.0
    is_active: Optional[bool] = True
    parameters: Optional[Dict[str, Any]] = {}

class RuleCreate(RuleBase):
    pass

class RuleUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    severity: Optional[AlertSeverity] = None
    weight: Optional[float] = None
    is_active: Optional[bool] = None
    parameters: Optional[Dict[str, Any]] = None

class RuleResponse(RuleBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
