from typing import List, Optional, Dict, Any
from pydantic import BaseModel

class GraphNode(BaseModel):
    id: str
    label: str
    type: str # "Account" or "Customer"
    customer_id: Optional[str] = None
    account_number: Optional[str] = None
    customer_name: Optional[str] = None
    risk_score: float
    risk_level: str
    country: str
    balance: Optional[float] = 0.0
    is_suspicious: bool = False
    details: Optional[Dict[str, Any]] = None

class GraphEdge(BaseModel):
    id: str
    source: str
    target: str
    amount: float
    currency: str = "USD"
    transaction_id: str
    timestamp: str
    transaction_type: str
    risk_score: float
    is_suspicious: bool = False
    pattern: Optional[str] = None

class NetworkGraphResponse(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    total_nodes: int
    total_edges: int
    detected_patterns: List[Dict[str, Any]] = []
    summary_metrics: Dict[str, Any] = {}
