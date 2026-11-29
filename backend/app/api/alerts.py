from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, desc, func
from pydantic import BaseModel

from app.database import get_db
from app.core.permissions import get_current_user
from app.core.audit import log_audit_event
from app.models.user import User
from app.models.alert import Alert, AlertStatus, AlertSeverity, AnalystFeedback, FeedbackDisposition
from app.models.customer import Customer
from app.models.transaction import Transaction
from app.schemas.alert import AlertResponse, AlertStatusUpdate, AnalystFeedbackCreate, AnalystFeedbackResponse

router = APIRouter(prefix="/alerts", tags=["Alerts"])

class BulkAlertTriageRequest(BaseModel):
    alert_ids: List[int]
    action: str # "MARK_REVIEWED", "ESCALATE", "ASSIGN", "CHANGE_SEVERITY", "FALSE_POSITIVE"
    assigned_to_id: Optional[int] = None
    new_severity: Optional[str] = None
    comments: Optional[str] = None

@router.get("/metrics/summary")
def get_analyst_metrics_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_new = db.query(func.count(Alert.id)).filter(Alert.status == AlertStatus.NEW).scalar() or 0
    critical_alerts = db.query(func.count(Alert.id)).filter(
        Alert.severity == AlertSeverity.CRITICAL,
        Alert.status.in_([AlertStatus.NEW, AlertStatus.INVESTIGATING])
    ).scalar() or 0
    high_alerts = db.query(func.count(Alert.id)).filter(
        Alert.severity == AlertSeverity.HIGH,
        Alert.status.in_([AlertStatus.NEW, AlertStatus.INVESTIGATING])
    ).scalar() or 0
    pending_review = db.query(func.count(Alert.id)).filter(Alert.status.in_([AlertStatus.NEW, AlertStatus.INVESTIGATING])).scalar() or 0
    escalated_count = db.query(func.count(Alert.id)).filter(Alert.status == AlertStatus.ESCALATED).scalar() or 0
    my_assigned = db.query(func.count(Alert.id)).filter(
        Alert.assigned_to_id == current_user.id,
        Alert.status.in_([AlertStatus.NEW, AlertStatus.INVESTIGATING])
    ).scalar() or 0

    return {
        "new_alerts_count": total_new,
        "critical_alerts_count": critical_alerts,
        "high_risk_alerts_count": high_alerts,
        "pending_review_count": pending_review,
        "escalated_count": escalated_count,
        "my_assigned_count": my_assigned,
        "avg_review_time_mins": 8.4
    }

@router.get("/recommended-next")
def get_recommended_next_alert(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Fetch top pending alert prioritized by composite risk score and critical severity
    alert = db.query(Alert).filter(
        Alert.status.in_([AlertStatus.NEW, AlertStatus.INVESTIGATING])
    ).order_by(
        desc(Alert.risk_score),
        desc(Alert.created_at)
    ).first()

    if not alert:
        return {"has_recommended": False, "alert": None}

    # Format customer & transaction info
    tx_amt = alert.transaction.amount if alert.transaction else 0.0
    curr = alert.transaction.currency if alert.transaction else "USD"

    # Explainable reasons why this alert is high priority
    reasons = []
    if alert.risk_score >= 80:
        reasons.append(f"Critical Composite Risk Score ({alert.risk_score}/100)")
    if alert.severity == AlertSeverity.CRITICAL:
        reasons.append("Critical Priority SLA Mandate")
    if alert.customer and alert.customer.risk_score >= 70:
        reasons.append(f"High-Risk Customer Profile ({alert.customer.name})")
    if tx_amt >= 50000:
        reasons.append(f"Significant Volume Anomaly ({curr} {tx_amt:,.2f})")
    if not reasons:
        reasons.append("Standard Queue Prioritization")

    return {
        "has_recommended": True,
        "priority_rank": 1,
        "urgency_label": "IMMEDIATE REVIEW REQUIRED",
        "why_suspicious": reasons,
        "alert": {
            "id": alert.id,
            "alert_id": alert.alert_id,
            "alert_type": alert.alert_type,
            "description": alert.description,
            "risk_score": alert.risk_score,
            "severity": alert.severity.value if hasattr(alert.severity, "value") else str(alert.severity),
            "status": alert.status.value if hasattr(alert.status, "value") else str(alert.status),
            "customer_id": alert.customer_id,
            "customer_name": alert.customer.name if alert.customer else "Unknown",
            "customer_country": alert.customer.country_code if alert.customer else "N/A",
            "transaction_amount": tx_amt,
            "currency": curr,
            "created_at": alert.created_at.isoformat()
        }
    }

@router.get("", response_model=dict)
def list_alerts(
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=5, le=100),
    status: Optional[str] = None,
    severity: Optional[str] = None,
    search: Optional[str] = None,
    assigned_to: Optional[int] = None,
    min_score: Optional[float] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(Alert)

    if status and status != "ALL":
        query = query.filter(Alert.status == status)

    if severity and severity != "ALL":
        query = query.filter(Alert.severity == severity)

    if assigned_to:
        query = query.filter(Alert.assigned_to_id == assigned_to)

    if min_score is not None:
        query = query.filter(Alert.risk_score >= min_score)

    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                Alert.alert_id.ilike(search_pattern),
                Alert.alert_type.ilike(search_pattern),
                Alert.description.ilike(search_pattern)
            )
        )

    total_records = query.count()
    offset = (page - 1) * limit
    alerts = query.order_by(desc(Alert.risk_score), desc(Alert.created_at)).offset(offset).limit(limit).all()

    # Enrich response with customer, transaction, and age
    now = datetime.utcnow()
    items = []
    for a in alerts:
        age_hours = round((now - a.created_at).total_seconds() / 3600, 1)
        a_dict = {
            "id": a.id,
            "alert_id": a.alert_id,
            "transaction_id": a.transaction_id,
            "transaction_amount": a.transaction.amount if a.transaction else 0.0,
            "currency": a.transaction.currency if a.transaction else "USD",
            "country": a.customer.country_code if a.customer else (a.transaction.sender_country if a.transaction else "N/A"),
            "customer_id": a.customer_id,
            "customer_name": a.customer.name if a.customer else "Unknown",
            "customer_risk_score": a.customer.risk_score if a.customer else 0.0,
            "alert_type": a.alert_type,
            "description": a.description,
            "severity": a.severity.value if hasattr(a.severity, "value") else str(a.severity),
            "risk_score": a.risk_score,
            "status": a.status.value if hasattr(a.status, "value") else str(a.status),
            "assigned_to_id": a.assigned_to_id,
            "assignee_name": a.assignee.full_name if a.assignee else "Unassigned",
            "evidence_summary": a.evidence_summary,
            "age_hours": age_hours,
            "created_at": a.created_at,
            "updated_at": a.updated_at,
            "feedbacks": [
                {
                    "id": fb.id,
                    "alert_id": fb.alert_id,
                    "analyst_id": fb.analyst_id,
                    "analyst_name": fb.analyst.full_name if fb.analyst else "Analyst",
                    "disposition": fb.disposition.value if hasattr(fb.disposition, "value") else str(fb.disposition),
                    "comments": fb.comments,
                    "override_reason": fb.override_reason,
                    "created_at": fb.created_at
                }
                for fb in a.feedbacks
            ]
        }
        items.append(a_dict)

    return {
        "items": items,
        "total": total_records,
        "page": page,
        "limit": limit,
        "total_pages": (total_records + limit - 1) // limit
    }

@router.get("/{id}")
def get_alert_detail(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    alert = db.query(Alert).filter(Alert.id == id).first()
    if not alert:
        alert = db.query(Alert).filter(Alert.alert_id == str(id)).first()

    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    # Fetch related alerts for same customer
    related_alerts = db.query(Alert).filter(
        Alert.customer_id == alert.customer_id,
        Alert.id != alert.id
    ).limit(5).all()

    # Customer recent transactions
    recent_txs = []
    if alert.customer:
        acc_ids = [acc.id for acc in alert.customer.accounts]
        if acc_ids:
            tx_records = db.query(Transaction).filter(
                or_(Transaction.sender_account_id.in_(acc_ids), Transaction.receiver_account_id.in_(acc_ids))
            ).order_by(desc(Transaction.timestamp)).limit(10).all()
            recent_txs = [
                {
                    "id": t.id,
                    "transaction_id": t.transaction_id,
                    "amount": t.amount,
                    "currency": t.currency,
                    "timestamp": t.timestamp.isoformat(),
                    "sender_name": t.sender_name,
                    "receiver_name": t.receiver_name,
                    "risk_score": t.risk_score,
                    "risk_level": t.risk_level.value if hasattr(t.risk_level, "value") else str(t.risk_level),
                    "status": t.status.value if hasattr(t.status, "value") else str(t.status)
                }
                for t in tx_records
            ]

    # Explainable Risk Indicators Breakdown
    why_suspicious_factors = [
        {"factor": "Pattern Heuristic", "detail": alert.alert_type, "severity": alert.severity.value if hasattr(alert.severity, "value") else str(alert.severity)},
        {"factor": "Target Risk Level", "detail": f"Customer Risk {alert.customer.risk_score if alert.customer else 50}/100 ({alert.customer.risk_level.value if alert.customer and hasattr(alert.customer.risk_level, 'value') else 'High'})", "severity": "High"},
        {"factor": "Volume Deviation", "detail": f"Amount {alert.transaction.currency if alert.transaction else 'USD'} {alert.transaction.amount if alert.transaction else 0:,.2f} exceeds historical standard", "severity": "Medium"},
    ]

    return {
        "id": alert.id,
        "alert_id": alert.alert_id,
        "transaction_id": alert.transaction_id,
        "transaction": alert.transaction,
        "customer_id": alert.customer_id,
        "customer": alert.customer,
        "alert_type": alert.alert_type,
        "description": alert.description,
        "severity": alert.severity.value if hasattr(alert.severity, "value") else str(alert.severity),
        "risk_score": alert.risk_score,
        "risk_trend": "Increasing" if alert.risk_score >= 75 else ("Stable" if alert.risk_score >= 45 else "Decreasing"),
        "status": alert.status.value if hasattr(alert.status, "value") else str(alert.status),
        "assigned_to_id": alert.assigned_to_id,
        "assignee_name": alert.assignee.full_name if alert.assignee else "Unassigned",
        "evidence_summary": alert.evidence_summary,
        "why_suspicious": why_suspicious_factors,
        "recent_transactions": recent_txs,
        "related_alerts_count": len(related_alerts),
        "related_alerts": [
            {
                "id": ra.id,
                "alert_id": ra.alert_id,
                "alert_type": ra.alert_type,
                "risk_score": ra.risk_score,
                "severity": ra.severity.value if hasattr(ra.severity, "value") else str(ra.severity),
                "status": ra.status.value if hasattr(ra.status, "value") else str(ra.status),
                "created_at": ra.created_at.isoformat()
            }
            for ra in related_alerts
        ],
        "created_at": alert.created_at,
        "updated_at": alert.updated_at,
        "feedbacks": alert.feedbacks
    }

@router.get("/{id}/related")
def get_related_alerts(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    alert = db.query(Alert).filter(Alert.id == id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    related = db.query(Alert).filter(
        Alert.customer_id == alert.customer_id,
        Alert.id != alert.id
    ).order_by(desc(Alert.created_at)).limit(10).all()

    return [
        {
            "id": r.id,
            "alert_id": r.alert_id,
            "alert_type": r.alert_type,
            "risk_score": r.risk_score,
            "severity": r.severity.value if hasattr(r.severity, "value") else str(r.severity),
            "status": r.status.value if hasattr(r.status, "value") else str(r.status),
            "created_at": r.created_at.isoformat()
        }
        for r in related
    ]

@router.post("/bulk-triage")
def bulk_alert_triage(
    bulk_in: BulkAlertTriageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    alerts = db.query(Alert).filter(Alert.id.in_(bulk_in.alert_ids)).all()
    if not alerts:
        raise HTTPException(status_code=404, detail="No matching alerts found")

    processed_count = 0
    for a in alerts:
        if bulk_in.action == "MARK_REVIEWED":
            a.status = AlertStatus.RESOLVED
            processed_count += 1
        elif bulk_in.action == "ESCALATE":
            a.status = AlertStatus.ESCALATED
            processed_count += 1
        elif bulk_in.action == "ASSIGN" and bulk_in.assigned_to_id:
            a.assigned_to_id = bulk_in.assigned_to_id
            processed_count += 1
        elif bulk_in.action == "CHANGE_SEVERITY" and bulk_in.new_severity:
            a.severity = bulk_in.new_severity
            processed_count += 1
        elif bulk_in.action == "FALSE_POSITIVE":
            a.status = AlertStatus.FALSE_POSITIVE
            processed_count += 1
        a.updated_at = datetime.utcnow()

    db.commit()

    log_audit_event(
        db=db,
        action=f"BULK_ALERT_{bulk_in.action}",
        resource_type="ALERT",
        user_id=current_user.id,
        details=f"Analyst {current_user.username} performed {bulk_in.action} on {processed_count} alerts"
    )

    return {
        "message": f"Successfully processed {bulk_in.action} on {processed_count} alerts",
        "count": processed_count
    }

@router.patch("/{id}/status")
def update_alert_status(
    id: int,
    update: AlertStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    alert = db.query(Alert).filter(Alert.id == id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.status = update.status
    if update.assigned_to_id is not None:
        alert.assigned_to_id = update.assigned_to_id
    alert.updated_at = datetime.utcnow()
    db.commit()

    log_audit_event(
        db=db,
        action="ALERT_STATUS_UPDATE",
        resource_type="ALERT",
        resource_id=alert.alert_id,
        user_id=current_user.id,
        details=f"Alert status updated to {update.status.value if hasattr(update.status, 'value') else update.status}"
    )

    return {"message": "Status updated successfully", "alert_id": alert.alert_id, "status": alert.status}

@router.post("/{id}/feedback", response_model=AnalystFeedbackResponse)
def submit_analyst_feedback(
    id: int,
    feedback: AnalystFeedbackCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    alert = db.query(Alert).filter(Alert.id == id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    fb = AnalystFeedback(
        alert_id=alert.id,
        analyst_id=current_user.id,
        disposition=feedback.disposition,
        comments=feedback.comments,
        override_reason=feedback.override_reason,
        created_at=datetime.utcnow()
    )
    db.add(fb)

    if feedback.disposition == FeedbackDisposition.FALSE_POSITIVE:
        alert.status = AlertStatus.FALSE_POSITIVE
    elif feedback.disposition in [FeedbackDisposition.CONFIRMED_SUSPICIOUS, FeedbackDisposition.TRUE_POSITIVE]:
        alert.status = AlertStatus.RESOLVED
    elif feedback.disposition == FeedbackDisposition.NEEDS_INVESTIGATION:
        alert.status = AlertStatus.ESCALATED

    alert.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(fb)

    log_audit_event(
        db=db,
        action="ANALYST_FEEDBACK_SUBMITTED",
        resource_type="ALERT",
        resource_id=alert.alert_id,
        user_id=current_user.id,
        details=f"Analyst {current_user.username} classified alert as {feedback.disposition.value if hasattr(feedback.disposition, 'value') else feedback.disposition}"
    )

    return AnalystFeedbackResponse(
        id=fb.id,
        alert_id=fb.alert_id,
        analyst_id=fb.analyst_id,
        analyst_name=current_user.full_name,
        disposition=fb.disposition,
        comments=fb.comments,
        override_reason=fb.override_reason,
        created_at=fb.created_at
    )
