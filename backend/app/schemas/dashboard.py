from typing import List, Dict, Any, Optional
from pydantic import BaseModel

class MetricCardData(BaseModel):
    title: str
    value: Any
    previous_value: Optional[Any] = None
    change_percentage: Optional[float] = None
    trend: Optional[str] = "up" # "up", "down", "neutral"
    status: Optional[str] = "normal" # "normal", "warning", "critical", "success"

class DashboardSummaryResponse(BaseModel):
    total_transactions_analyzed: int
    suspicious_transactions_count: int
    high_risk_customers_count: int
    open_aml_alerts_count: int
    confirmed_suspicious_cases_count: int
    false_positive_rate: float
    total_transaction_value: float
    average_risk_score: float
    detection_rate: float
    model_precision: float
    model_recall: float
    model_f1: float

class TrendPoint(BaseModel):
    date: str
    total_volume: float
    total_count: int
    suspicious_count: int
    suspicious_amount: float
    alert_count: int

class CategoryBreakdown(BaseModel):
    category: str
    count: int
    amount: float
    percentage: float

class GeographicRiskPoint(BaseModel):
    country_code: str
    country_name: str
    transaction_volume: float
    transaction_count: int
    suspicious_count: int
    average_risk_score: float
    total_suspicious_amount: float
    is_high_risk: bool

class TopSuspiciousCustomer(BaseModel):
    id: int
    customer_id: str
    name: str
    country_code: str
    risk_score: float
    risk_level: str
    suspicious_transaction_count: int
    total_volume: float
