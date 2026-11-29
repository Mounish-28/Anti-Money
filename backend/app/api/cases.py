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
from app.models.investigation import InvestigationCase, CaseNote, CaseStatus
from app.models.customer import Customer, Account
from app.models.transaction import Transaction
from app.models.alert import Alert
from app.schemas.investigation import CaseCreate, CaseUpdate, CaseResponse, CaseNoteCreate, CaseNoteResponse

router = APIRouter(prefix="/cases", tags=["Investigation Cases"])

class CaseEvidenceItem(BaseModel):
    title: str
    evidence_type: str # "DOCUMENT", "TRANSACTION_TRACE", "IP_LOG", "SANCTION_MATCH", "DEVICE_FINGERPRINT", "ANALYST_MEMO"
    description: str
    file_name: Optional[str] = None
    tags: Optional[List[str]] = []
    linked_entity: Optional[str] = None

@router.get("/metrics/summary")
def get_investigator_metrics_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    total_open = db.query(func.count(InvestigationCase.id)).filter(InvestigationCase.status != CaseStatus.CLOSED).scalar() or 0
    high_priority = db.query(func.count(InvestigationCase.id)).filter(
        InvestigationCase.risk_level.in_(["Critical", "High"]),
        InvestigationCase.status != CaseStatus.CLOSED
    ).scalar() or 0
    overdue_cases = db.query(func.count(InvestigationCase.id)).filter(
        InvestigationCase.created_at <= (datetime.utcnow() - timedelta(days=14)),
        InvestigationCase.status != CaseStatus.CLOSED
    ).scalar() or 0
    escalated = db.query(func.count(InvestigationCase.id)).filter(
        InvestigationCase.status == CaseStatus.ESCALATED
    ).scalar() or 0
    awaiting_review = db.query(func.count(InvestigationCase.id)).filter(
        InvestigationCase.status == CaseStatus.UNDER_INVESTIGATION
    ).scalar() or 0
    closed_cases = db.query(func.count(InvestigationCase.id)).filter(
        InvestigationCase.status == CaseStatus.CLOSED
    ).scalar() or 0

    return {
        "open_investigations_count": total_open,
        "high_priority_cases_count": high_priority,
        "overdue_cases_count": overdue_cases,
        "escalated_cases_count": escalated,
        "cases_awaiting_review_count": awaiting_review,
        "closed_cases_count": closed_cases
    }

@router.get("", response_model=dict)
def list_cases(
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=5, le=100),
    status: Optional[str] = None,
    risk_level: Optional[str] = None,
    search: Optional[str] = None,
    assigned_to: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(InvestigationCase)

    if status and status != "ALL":
        query = query.filter(InvestigationCase.status == status)

    if risk_level and risk_level != "ALL":
        query = query.filter(InvestigationCase.risk_level == risk_level)

    if assigned_to:
        query = query.filter(InvestigationCase.assigned_to_id == assigned_to)

    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            or_(
                InvestigationCase.case_id.ilike(search_pattern),
                InvestigationCase.title.ilike(search_pattern),
                InvestigationCase.summary.ilike(search_pattern)
            )
        )

    total_records = query.count()
    offset = (page - 1) * limit
    cases = query.order_by(desc(InvestigationCase.created_at)).offset(offset).limit(limit).all()

    items = []
    now = datetime.utcnow()
    for c in cases:
        days_open = (now - c.created_at).days
        is_overdue = days_open >= 14 and c.status != CaseStatus.CLOSED

        items.append({
            "id": c.id,
            "case_id": c.case_id,
            "title": c.title,
            "summary": c.summary,
            "customer_id": c.customer_id,
            "customer_name": c.customer.name if c.customer else "Unknown",
            "customer_country": c.customer.country_code if c.customer else "N/A",
            "alert_id": c.alert_id,
            "assigned_to_id": c.assigned_to_id,
            "assignee_name": c.assignee.full_name if c.assignee else "Unassigned",
            "status": c.status.value if hasattr(c.status, "value") else str(c.status),
            "risk_level": c.risk_level.value if hasattr(c.risk_level, "value") else str(c.risk_level),
            "total_suspicious_amount": c.total_suspicious_amount,
            "transaction_count": c.transaction_count,
            "sar_filing_status": c.sar_filing_status,
            "sar_reference_number": c.sar_reference_number,
            "days_open": days_open,
            "is_overdue": is_overdue,
            "created_at": c.created_at,
            "updated_at": c.updated_at,
            "notes_count": len(c.notes)
        })

    return {
        "items": items,
        "total": total_records,
        "page": page,
        "limit": limit,
        "total_pages": (total_records + limit - 1) // limit
    }

@router.get("/{id}")
def get_case_detail(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(InvestigationCase).filter(InvestigationCase.id == id).first()
    if not case:
        case = db.query(InvestigationCase).filter(InvestigationCase.case_id == str(id)).first()

    if not case:
        raise HTTPException(status_code=404, detail="Investigation case not found")

    # Fetch customer transactions
    tx_list = []
    if case.customer:
        acc_ids = [acc.id for acc in case.customer.accounts]
        if acc_ids:
            txs = db.query(Transaction).filter(
                or_(Transaction.sender_account_id.in_(acc_ids), Transaction.receiver_account_id.in_(acc_ids))
            ).order_by(desc(Transaction.timestamp)).limit(15).all()
            tx_list = [
                {
                    "id": t.id,
                    "transaction_id": t.transaction_id,
                    "timestamp": t.timestamp.isoformat(),
                    "amount": t.amount,
                    "currency": t.currency,
                    "sender_name": t.sender_name,
                    "receiver_name": t.receiver_name,
                    "sender_country": t.sender_country,
                    "receiver_country": t.receiver_country,
                    "transaction_type": t.transaction_type.value if hasattr(t.transaction_type, "value") else str(t.transaction_type),
                    "status": t.status.value if hasattr(t.status, "value") else str(t.status),
                    "risk_score": t.risk_score
                }
                for t in txs
            ]

    # Calculate inbound vs outbound volume
    inbound_vol = sum(t["amount"] for t in tx_list if case.customer and t["receiver_name"] == case.customer.name)
    outbound_vol = sum(t["amount"] for t in tx_list if case.customer and t["sender_name"] == case.customer.name)

    evidence_items = (case.evidence_payload or {}).get("items", [])

    return {
        "id": case.id,
        "case_id": case.case_id,
        "title": case.title,
        "summary": case.summary,
        "customer_id": case.customer_id,
        "customer": case.customer,
        "alert_id": case.alert_id,
        "alert": case.alert,
        "assigned_to_id": case.assigned_to_id,
        "assignee_name": case.assignee.full_name if case.assignee else "Unassigned",
        "status": case.status.value if hasattr(case.status, "value") else str(case.status),
        "risk_level": case.risk_level.value if hasattr(case.risk_level, "value") else str(case.risk_level),
        "total_suspicious_amount": case.total_suspicious_amount,
        "transaction_count": case.transaction_count,
        "inbound_volume": round(inbound_vol, 2),
        "outbound_volume": round(outbound_vol, 2),
        "evidence_items": evidence_items,
        "evidence_payload": case.evidence_payload,
        "transactions": tx_list,
        "sar_filing_status": case.sar_filing_status,
        "sar_reference_number": case.sar_reference_number,
        "created_at": case.created_at,
        "updated_at": case.updated_at,
        "notes": [
            {
                "id": n.id,
                "case_id": n.case_id,
                "author_id": n.author_id,
                "author_name": n.author.full_name if n.author else "Investigator",
                "note": n.note,
                "note_type": n.note_type,
                "created_at": n.created_at
            }
            for n in case.notes
        ]
    }

@router.get("/{id}/entity-graph")
def get_case_entity_graph(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(InvestigationCase).filter(InvestigationCase.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    nodes = []
    links = []

    # 1. Target Customer Node
    target_cust = case.customer
    if target_cust:
        nodes.append({
            "id": f"cust_{target_cust.id}",
            "label": target_cust.name,
            "type": "customer",
            "risk_score": target_cust.risk_score,
            "risk_level": target_cust.risk_level.value if hasattr(target_cust.risk_level, "value") else str(target_cust.risk_level),
            "details": f"Target Entity • {target_cust.country_code} • {target_cust.customer_type.value if hasattr(target_cust.customer_type, 'value') else 'Individual'}"
        })

        # 2. Accounts
        for acc in target_cust.accounts:
            nodes.append({
                "id": f"acc_{acc.id}",
                "label": acc.account_number,
                "type": "account",
                "details": f"{acc.account_type} • Balance: {acc.currency} {acc.balance:,.2f}"
            })
            links.append({
                "source": f"cust_{target_cust.id}",
                "target": f"acc_{acc.id}",
                "type": "OWNS_ACCOUNT"
            })

            # 3. Connected Counterparties & Beneficiaries via Transactions
            txs = db.query(Transaction).filter(
                or_(Transaction.sender_account_id == acc.id, Transaction.receiver_account_id == acc.id)
            ).limit(8).all()

            for t in txs:
                is_sender = (t.sender_account_id == acc.id)
                counter_name = t.receiver_name if is_sender else t.sender_name
                counter_id = f"party_{t.id}"

                nodes.append({
                    "id": counter_id,
                    "label": counter_name,
                    "type": "beneficiary",
                    "details": f"Counterparty in {t.sender_country if not is_sender else t.receiver_country} • {t.currency} {t.amount:,.2f}"
                })

                if is_sender:
                    links.append({
                        "source": f"acc_{acc.id}",
                        "target": counter_id,
                        "type": "TRANSFER_OUT",
                        "amount": t.amount,
                        "currency": t.currency
                    })
                else:
                    links.append({
                        "source": counter_id,
                        "target": f"acc_{acc.id}",
                        "type": "TRANSFER_IN",
                        "amount": t.amount,
                        "currency": t.currency
                    })

        # 4. Connected Device & IP Nodes
        nodes.append({
            "id": f"dev_{target_cust.id}",
            "label": "MacBook Pro / Chrome (OSX)",
            "type": "device",
            "details": "Fingerprint: #A910-88X (Flagged Tor Exit Node)"
        })
        links.append({
            "source": f"cust_{target_cust.id}",
            "target": f"dev_{target_cust.id}",
            "type": "AUTHENTICATED_FROM"
        })

        nodes.append({
            "id": f"ip_{target_cust.id}",
            "label": "185.220.101.5 (Panama Proxy)",
            "type": "ip_address",
            "details": "IP Proxy / VPN Gateway flagged by FATF geo-intelligence"
        })
        links.append({
            "source": f"dev_{target_cust.id}",
            "target": f"ip_{target_cust.id}",
            "type": "ROUTED_THROUGH"
        })

        # 5. Connected Company Node
        nodes.append({
            "id": f"comp_{target_cust.id}",
            "label": f"{target_cust.name} Offshore Trading FZE",
            "type": "company",
            "details": "Shell Company Jurisdiction: British Virgin Islands (BVI)"
        })
        links.append({
            "source": f"cust_{target_cust.id}",
            "target": f"comp_{target_cust.id}",
            "type": "BENEFICIAL_OWNER"
        })

    return {
        "case_id": case.case_id,
        "nodes": nodes,
        "links": links
    }

@router.get("/{id}/timeline")
def get_case_timeline(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(InvestigationCase).filter(InvestigationCase.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    events = [
        {
            "stage": "Alert Triggered",
            "title": f"Surveillance Alert Flagged ({case.alert.alert_type if case.alert else 'Automated Rule Violation'})",
            "description": f"Pipeline generated high-risk alert with composite score {case.customer.risk_score if case.customer else 85}/100.",
            "timestamp": case.created_at - timedelta(hours=4),
            "actor": "AML Detection Engine"
        },
        {
            "stage": "Triage & Assignment",
            "title": "Alert Escalated to Investigation",
            "description": f"Assigned to investigator {case.assignee.full_name if case.assignee else 'Investigator'}.",
            "timestamp": case.created_at,
            "actor": case.assignee.full_name if case.assignee else "Lead Analyst"
        }
    ]

    for idx, note in enumerate(case.notes):
        events.append({
            "stage": "Evidence / Note",
            "title": f"Investigator Note ({note.note_type})",
            "description": note.note,
            "timestamp": note.created_at,
            "actor": note.author.full_name if note.author else "Investigator"
        })

    if case.status == CaseStatus.CLOSED:
        events.append({
            "stage": "Case Resolved",
            "title": "Investigation Closed & Disposition Filed",
            "description": f"Case finalized. SAR status: {case.sar_filing_status}.",
            "timestamp": case.updated_at,
            "actor": case.assignee.full_name if case.assignee else "Investigator"
        })

    return sorted(events, key=lambda x: x["timestamp"])

@router.post("/{id}/evidence")
def add_case_evidence(
    id: int,
    evidence_in: CaseEvidenceItem,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(InvestigationCase).filter(InvestigationCase.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    payload = case.evidence_payload or {}
    items = payload.get("items", [])

    new_item = {
        "id": f"EVID-{len(items) + 1}",
        "title": evidence_in.title,
        "evidence_type": evidence_in.evidence_type,
        "description": evidence_in.description,
        "file_name": evidence_in.file_name or "evidence_attachment.pdf",
        "tags": evidence_in.tags or [],
        "linked_entity": evidence_in.linked_entity,
        "added_by": current_user.full_name,
        "added_at": datetime.utcnow().isoformat()
    }
    items.append(new_item)
    payload["items"] = items

    case.evidence_payload = payload
    case.updated_at = datetime.utcnow()
    db.commit()

    log_audit_event(
        db=db,
        action="EVIDENCE_ATTACHED",
        resource_type="CASE",
        resource_id=case.case_id,
        user_id=current_user.id,
        details=f"Investigator {current_user.username} attached evidence: {evidence_in.title}"
    )

    return {"message": "Evidence attached successfully", "evidence_item": new_item}

@router.get("/{id}/summary-report")
def get_case_summary_report(
    id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(InvestigationCase).filter(InvestigationCase.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    return {
        "case_id": case.case_id,
        "title": case.title,
        "subject_name": case.customer.name if case.customer else "N/A",
        "subject_id": case.customer.customer_id if case.customer else "N/A",
        "jurisdiction": case.customer.country_code if case.customer else "N/A",
        "risk_level": case.risk_level.value if hasattr(case.risk_level, "value") else str(case.risk_level),
        "status": case.status.value if hasattr(case.status, "value") else str(case.status),
        "total_suspicious_volume": case.total_suspicious_amount,
        "sar_filing_status": case.sar_filing_status,
        "sar_reference_number": case.sar_reference_number or "SAR-PENDING-SUBMISSION",
        "investigation_summary": case.summary,
        "evidence_count": len((case.evidence_payload or {}).get("items", [])),
        "key_risk_indicators": [
            "Rapid pass-through layering velocity",
            "High-risk corridor jurisdiction exposure",
            "Complex entity structuring across multiple shell accounts"
        ],
        "investigator_findings": "Substantial evidence of coordinated smurfing and fund diversion requiring regulatory SAR filing.",
        "recommended_action": "File Suspicious Activity Report (SAR) with Financial Intelligence Unit & freeze target accounts.",
        "generated_at": datetime.utcnow().isoformat(),
        "generated_by": current_user.full_name
    }

@router.post("", response_model=dict)
def create_case(
    case_in: CaseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    now_ts = int(datetime.utcnow().timestamp()) % 100000
    new_case = InvestigationCase(
        case_id=f"CASE-2026-{now_ts}",
        title=case_in.title,
        summary=case_in.summary,
        customer_id=case_in.customer_id,
        alert_id=case_in.alert_id,
        assigned_to_id=case_in.assigned_to_id or current_user.id,
        status=case_in.status or CaseStatus.OPEN,
        risk_level=case_in.risk_level,
        total_suspicious_amount=case_in.total_suspicious_amount or 0.0,
        transaction_count=case_in.transaction_count or 0,
        evidence_payload=case_in.evidence_payload or {
            "items": [
                {
                    "id": "EVID-1",
                    "title": "Initial Transaction Anomaly Dossier",
                    "evidence_type": "TRANSACTION_TRACE",
                    "description": "Automated ledger trace captured by detection pipeline.",
                    "file_name": "tx_trace_report.pdf",
                    "tags": ["Automated", "Initial Flag"],
                    "added_by": current_user.full_name,
                    "added_at": datetime.utcnow().isoformat()
                }
            ]
        },
        created_at=datetime.utcnow()
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)

    log_audit_event(
        db=db,
        action="CASE_CREATED",
        resource_type="CASE",
        resource_id=new_case.case_id,
        user_id=current_user.id,
        details=f"Investigation case {new_case.case_id} opened by {current_user.username}"
    )

    return {"message": "Case created successfully", "case_id": new_case.case_id, "id": new_case.id}

@router.patch("/{id}")
def update_case(
    id: int,
    update: CaseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(InvestigationCase).filter(InvestigationCase.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Investigation case not found")

    if update.title is not None:
        case.title = update.title
    if update.summary is not None:
        case.summary = update.summary
    if update.assigned_to_id is not None:
        case.assigned_to_id = update.assigned_to_id
    if update.status is not None:
        case.status = update.status
    if update.risk_level is not None:
        case.risk_level = update.risk_level
    if update.sar_filing_status is not None:
        case.sar_filing_status = update.sar_filing_status
    if update.sar_reference_number is not None:
        case.sar_reference_number = update.sar_reference_number

    case.updated_at = datetime.utcnow()
    db.commit()

    log_audit_event(
        db=db,
        action="CASE_UPDATED",
        resource_type="CASE",
        resource_id=case.case_id,
        user_id=current_user.id,
        details=f"Case {case.case_id} updated. Status: {case.status.value if hasattr(case.status, 'value') else case.status}"
    )

    return {"message": "Case updated successfully", "case_id": case.case_id}

@router.post("/{id}/notes", response_model=CaseNoteResponse)
def add_case_note(
    id: int,
    note_in: CaseNoteCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    case = db.query(InvestigationCase).filter(InvestigationCase.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Investigation case not found")

    note = CaseNote(
        case_id=case.id,
        author_id=current_user.id,
        note=note_in.note,
        note_type=note_in.note_type or "General Note",
        created_at=datetime.utcnow()
    )
    db.add(note)
    db.commit()
    db.refresh(note)

    return CaseNoteResponse(
        id=note.id,
        case_id=note.case_id,
        author_id=note.author_id,
        author_name=current_user.full_name,
        note=note.note,
        note_type=note.note_type,
        created_at=note.created_at
    )
