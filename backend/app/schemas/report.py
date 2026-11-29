from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel

class ReportGenerateRequest(BaseModel):
    report_type: str # "DAILY_AML", "CUSTOMER_RISK", "SUSPICIOUS_TX", "ALERT_PERFORMANCE", "FALSE_POSITIVE", "INVESTIGATION"
    format: Optional[str] = "JSON" # "JSON", "CSV", "PDF"
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    customer_id: Optional[str] = None
    case_id: Optional[str] = None
    severity: Optional[str] = None

class ReportResponse(BaseModel):
    report_id: str
    report_type: str
    generated_at: datetime
    format: str
    title: str
    summary_stats: Dict[str, Any]
    data: Optional[List[Dict[str, Any]]] = None
    download_url: Optional[str] = None
