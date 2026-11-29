from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, asc

from app.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.models.transaction import Transaction, TransactionType, TransactionStatus
from app.models.customer import RiskLevel
from app.schemas.transaction import TransactionResponse, PaginatedTransactionsResponse

router = APIRouter(prefix="/transactions", tags=["Transactions"])

@router.get("", response_model=PaginatedTransactionsResponse)
def list_transactions(
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=5, le=100),
    search: Optional[str] = None,
    risk_level: Optional[str] = None,
    transaction_type: Optional[str] = None,
    country: Optional[str] = None,
    status: Optional[str] = None,
    min_amount: Optional[float] = None,
    max_amount: Optional[float] = None,
    sort_by: Optional[str] = "timestamp",
    sort_order: Optional[str] = "desc",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Transaction)

    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Transaction.transaction_id.ilike(search_pattern),
                Transaction.sender_name.ilike(search_pattern),
                Transaction.receiver_name.ilike(search_pattern),
            )
        )

    if risk_level:
        query = query.filter(Transaction.risk_level == risk_level)

    if transaction_type:
        query = query.filter(Transaction.transaction_type == transaction_type)

    if country:
        query = query.filter(
            or_(
                Transaction.sender_country == country,
                Transaction.receiver_country == country
            )
        )

    if status:
        query = query.filter(Transaction.status == status)

    if min_amount is not None:
        query = query.filter(Transaction.amount >= min_amount)

    if max_amount is not None:
        query = query.filter(Transaction.amount <= max_amount)

    total_records = query.count()

    # Sorting
    sort_column = getattr(Transaction, sort_by, Transaction.timestamp)
    if sort_order.lower() == "asc":
        query = query.order_by(asc(sort_column))
    else:
        query = query.order_by(desc(sort_column))

    offset = (page - 1) * limit
    transactions = query.offset(offset).limit(limit).all()

    return PaginatedTransactionsResponse(
        items=transactions,
        total=total_records,
        page=page,
        limit=limit,
        total_pages=(total_records + limit - 1) // limit
    )

@router.get("/{id}", response_model=TransactionResponse)
def get_transaction_detail(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    tx = db.query(Transaction).filter(Transaction.id == id).first()
    if not tx:
        tx = db.query(Transaction).filter(Transaction.transaction_id == str(id)).first()

    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")

    return tx
