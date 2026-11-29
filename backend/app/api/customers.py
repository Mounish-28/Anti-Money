from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc

from app.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.models.customer import Customer, Account, Country, RiskLevel, KYCStatus
from app.models.transaction import Transaction
from app.schemas.customer import CustomerResponse, CustomerDetailResponse, PaginatedCustomersResponse

router = APIRouter(prefix="/customers", tags=["Customers"])

@router.get("", response_model=PaginatedCustomersResponse)
def list_customers(
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=5, le=100),
    search: Optional[str] = None,
    risk_level: Optional[str] = None,
    kyc_status: Optional[str] = None,
    country: Optional[str] = None,
    customer_type: Optional[str] = None,
    sort_by: Optional[str] = "risk_score",
    sort_order: Optional[str] = "desc",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Customer)

    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Customer.customer_id.ilike(search_pattern),
                Customer.name.ilike(search_pattern),
                Customer.email.ilike(search_pattern)
            )
        )

    if risk_level:
        query = query.filter(Customer.risk_level == risk_level)

    if kyc_status:
        query = query.filter(Customer.kyc_status == kyc_status)

    if country:
        query = query.filter(Customer.country_code == country)

    if customer_type:
        query = query.filter(Customer.customer_type == customer_type)

    total_records = query.count()

    # Sorting
    sort_column = getattr(Customer, sort_by, Customer.risk_score)
    if sort_order.lower() == "asc":
        query = query.order_by(asc(sort_column))
    else:
        query = query.order_by(desc(sort_column))

    offset = (page - 1) * limit
    customers = query.offset(offset).limit(limit).all()

    return PaginatedCustomersResponse(
        items=customers,
        total=total_records,
        page=page,
        limit=limit,
        total_pages=(total_records + limit - 1) // limit
    )

@router.get("/{id}", response_model=CustomerDetailResponse)
def get_customer_detail(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = db.query(Customer).filter(Customer.id == id).first()
    if not customer:
        customer = db.query(Customer).filter(Customer.customer_id == str(id)).first()

    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Fetch recent counterparties
    account_ids = [acc.id for acc in customer.accounts]
    recent_txs = (
        db.query(Transaction)
        .filter(or_(Transaction.sender_account_id.in_(account_ids), Transaction.receiver_account_id.in_(account_ids)))
        .order_by(Transaction.timestamp.desc())
        .limit(30)
        .all()
    )

    counterparties = []
    anomalies = []
    for tx in recent_txs:
        is_sender = tx.sender_account_id in account_ids
        cp_name = tx.receiver_name if is_sender else tx.sender_name
        cp_country = tx.receiver_country if is_sender else tx.sender_country
        
        counterparties.append({
            "counterparty_name": cp_name,
            "country": cp_country,
            "direction": "OUTGOING" if is_sender else "INCOMING",
            "amount": tx.amount,
            "risk_score": tx.risk_score,
            "timestamp": tx.timestamp.isoformat()
        })

        if tx.risk_score >= 50.0:
            anomalies.append({
                "transaction_id": tx.transaction_id,
                "amount": tx.amount,
                "risk_score": tx.risk_score,
                "pattern": tx.pattern_detected or "High Risk Transfer",
                "timestamp": tx.timestamp.isoformat()
            })

    res = CustomerDetailResponse.model_validate(customer)
    res.recent_counterparties = counterparties[:10]
    res.historical_anomalies = anomalies[:10]
    res.normal_transaction_range = {
        "min": round((customer.avg_transaction_amount or 500.0) * 0.3, 2),
        "max": round((customer.avg_transaction_amount or 500.0) * 2.5, 2),
        "avg": round(customer.avg_transaction_amount or 500.0, 2)
    }

    return res

@router.get("/{id}/transactions")
def get_customer_transactions(
    id: int,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    customer = db.query(Customer).filter(Customer.id == id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    account_ids = [acc.id for acc in customer.accounts]
    txs = (
        db.query(Transaction)
        .filter(or_(Transaction.sender_account_id.in_(account_ids), Transaction.receiver_account_id.in_(account_ids)))
        .order_by(Transaction.timestamp.desc())
        .limit(limit)
        .all()
    )
    return txs
