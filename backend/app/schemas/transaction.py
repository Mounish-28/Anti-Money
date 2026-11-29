from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, ConfigDict
from app.models.transaction import TransactionType, TransactionStatus
from app.models.customer import RiskLevel

class RiskIndicator(BaseModel):
    indicator: str
    severity: str
    description: str
    confidence_score: float
    contribution: Optional[float] = None

class TransactionBase(BaseModel):
    amount: float
    currency: Optional[str] = "USD"
    sender_account_id: int
    receiver_account_id: int
    sender_name: str
    receiver_name: str
    sender_country: str
    receiver_country: str
    transaction_type: Optional[TransactionType] = TransactionType.WIRE_TRANSFER
    status: Optional[TransactionStatus] = TransactionStatus.COMPLETED

class TransactionCreate(TransactionBase):
    timestamp: Optional[datetime] = None

class TransactionResponse(TransactionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    transaction_id: str
    timestamp: datetime
    risk_score: float
    risk_level: RiskLevel
    rule_score: float
    ml_score: float
    customer_score: float
    network_score: float
    geo_score: float
    pattern_detected: Optional[str] = None
    rule_violations: Optional[List[Dict[str, Any]]] = None
    risk_indicators: Optional[List[RiskIndicator]] = None
    ml_feature_importances: Optional[Dict[str, float]] = None

class PaginatedTransactionsResponse(BaseModel):
    items: List[TransactionResponse]
    total: int
    page: int
    limit: int
    total_pages: int

class TransactionAnalyzeRequest(BaseModel):
    amount: float
    currency: Optional[str] = "USD"
    sender_account_number: str
    receiver_account_number: str
    sender_name: str
    receiver_name: str
    sender_country: str
    receiver_country: str
    transaction_type: Optional[str] = "Wire Transfer"
    timestamp: Optional[datetime] = None

class TransactionAnalyzeResponse(BaseModel):
    transaction_id: str
    risk_score: float
    risk_level: str
    is_suspicious: bool
    component_scores: Dict[str, float]
    rule_violations: List[Dict[str, Any]]
    risk_indicators: List[RiskIndicator]
    ml_explanation: Dict[str, Any]
    network_pattern: Optional[str] = None
    recommended_action: str
