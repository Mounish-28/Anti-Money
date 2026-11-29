from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_

from app.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.models.customer import Customer, Account
from app.models.transaction import Transaction
from app.models.alert import Alert
from app.models.investigation import InvestigationCase

router = APIRouter(prefix="/search", tags=["Global Search"])

@router.get("")
def universal_search(
    q: str = Query(..., min_length=1, max_length=100),
    limit_per_category: int = Query(5, ge=1, le=20),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query_str = q.strip()
    pattern = f"%{query_str}%"

    # 1. Customers
    customers = db.query(Customer).filter(
        or_(
            Customer.name.ilike(pattern),
            Customer.customer_id.ilike(pattern),
            Customer.email.ilike(pattern),
            Customer.phone.ilike(pattern)
        )
    ).limit(limit_per_category).all()

    # 2. Accounts
    accounts = db.query(Account).filter(
        Account.account_number.ilike(pattern)
    ).limit(limit_per_category).all()

    # 3. Transactions
    transactions = db.query(Transaction).filter(
        or_(
            Transaction.transaction_id.ilike(pattern),
            Transaction.sender_name.ilike(pattern),
            Transaction.receiver_name.ilike(pattern)
        )
    ).limit(limit_per_category).all()

    # 4. Alerts
    alerts = db.query(Alert).filter(
        or_(
            Alert.alert_id.ilike(pattern),
            Alert.alert_type.ilike(pattern),
            Alert.description.ilike(pattern)
        )
    ).limit(limit_per_category).all()

    # 5. Cases
    cases = db.query(InvestigationCase).filter(
        or_(
            InvestigationCase.case_id.ilike(pattern),
            InvestigationCase.title.ilike(pattern),
            InvestigationCase.summary.ilike(pattern)
        )
    ).limit(limit_per_category).all()

    # 6. Users (if user is Admin or Investigator)
    users = []
    if current_user.role in ["Admin", "Investigator"]:
        users = db.query(User).filter(
            or_(
                User.username.ilike(pattern),
                User.full_name.ilike(pattern),
                User.email.ilike(pattern)
            )
        ).limit(limit_per_category).all()

    total_matches = (
        len(customers) + len(accounts) + len(transactions) +
        len(alerts) + len(cases) + len(users)
    )

    return {
        "query": query_str,
        "total_matches": total_matches,
        "results": {
            "customers": [
                {
                    "id": c.id,
                    "title": c.name,
                    "subtitle": f"{c.customer_id} • {c.country_code} • Risk: {c.risk_score}/100",
                    "risk_score": c.risk_score,
                    "risk_level": c.risk_level.value if hasattr(c.risk_level, "value") else str(c.risk_level),
                    "link": f"/customers/{c.id}",
                    "type": "customer"
                }
                for c in customers
            ],
            "accounts": [
                {
                    "id": a.id,
                    "title": a.account_number,
                    "subtitle": f"Customer: {a.customer.name if a.customer else 'N/A'} • {a.currency} {a.balance:,.2f}",
                    "link": f"/customers/{a.customer_id}",
                    "type": "account"
                }
                for a in accounts
            ],
            "transactions": [
                {
                    "id": t.id,
                    "title": f"{t.transaction_id} — {t.currency} {t.amount:,.2f}",
                    "subtitle": f"{t.sender_name} → {t.receiver_name} ({t.sender_country} to {t.receiver_country})",
                    "risk_score": t.risk_score,
                    "risk_level": t.risk_level.value if hasattr(t.risk_level, "value") else str(t.risk_level),
                    "link": f"/transactions/{t.id}",
                    "type": "transaction"
                }
                for t in transactions
            ],
            "alerts": [
                {
                    "id": a.id,
                    "title": f"{a.alert_id} — {a.alert_type}",
                    "subtitle": f"Target: {a.customer.name if a.customer else 'N/A'} • Risk: {a.risk_score}/100 • Status: {a.status.value}",
                    "severity": a.severity.value if hasattr(a.severity, "value") else str(a.severity),
                    "risk_score": a.risk_score,
                    "link": f"/alerts/{a.id}",
                    "type": "alert"
                }
                for a in alerts
            ],
            "cases": [
                {
                    "id": c.id,
                    "title": f"{c.case_id} — {c.title}",
                    "subtitle": f"Target: {c.customer.name if c.customer else 'N/A'} • Status: {c.status.value} • Risk: {c.risk_level.value}",
                    "risk_level": c.risk_level.value if hasattr(c.risk_level, "value") else str(c.risk_level),
                    "link": f"/investigations/{c.id}",
                    "type": "case"
                }
                for c in cases
            ],
            "users": [
                {
                    "id": u.id,
                    "title": u.full_name,
                    "subtitle": f"@{u.username} • Role: {u.role.value if hasattr(u.role, 'value') else str(u.role)} • {u.department}",
                    "link": f"/admin/users",
                    "type": "user"
                }
                for u in users
            ]
        }
    }
