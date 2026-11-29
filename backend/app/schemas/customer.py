from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, ConfigDict
from app.models.customer import CustomerType, KYCStatus, RiskLevel

class CountryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    name: str
    is_fatf_grey: int
    is_fatf_black: int
    is_tax_haven: int
    base_risk_score: float

class AccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    account_number: str
    account_type: str
    currency: str
    balance: float
    status: str
    is_shell_suspect: int
    created_at: datetime

class CustomerBase(BaseModel):
    customer_id: str
    name: str
    customer_type: CustomerType
    email: Optional[str] = None
    phone: Optional[str] = None
    country_code: str
    kyc_status: KYCStatus
    occupation_industry: Optional[str] = None
    expected_monthly_turnover: Optional[float] = 5000.0

class CustomerResponse(CustomerBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    avg_transaction_amount: float
    total_volume: float
    transaction_count: int
    suspicious_transaction_count: int
    risk_score: float
    risk_level: RiskLevel
    behavioral_profile: Optional[Dict[str, Any]] = None
    created_at: datetime
    last_activity: datetime
    accounts: List[AccountResponse] = []

class PaginatedCustomersResponse(BaseModel):
    items: List[CustomerResponse]
    total: int
    page: int
    limit: int
    total_pages: int

class CustomerDetailResponse(CustomerResponse):
    recent_counterparties: Optional[List[Dict[str, Any]]] = []
    historical_anomalies: Optional[List[Dict[str, Any]]] = []
    normal_transaction_range: Optional[Dict[str, float]] = None
