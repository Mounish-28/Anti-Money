from datetime import datetime
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.models.customer import Customer, Account, Country
from app.detection.engine import AMLDetectionEngine
from app.schemas.transaction import TransactionAnalyzeRequest, TransactionAnalyzeResponse

router = APIRouter(prefix="/detection", tags=["Detection Engine"])

@router.post("/analyze", response_model=TransactionAnalyzeResponse)
def analyze_single_transaction(
    request: TransactionAnalyzeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Lookup accounts
    sender_acc = db.query(Account).filter(Account.account_number == request.sender_account_number).first()
    receiver_acc = db.query(Account).filter(Account.account_number == request.receiver_account_number).first()

    # Fallback or synthetic temporary account if not found in db
    if not sender_acc:
        sender_cust = Customer(
            customer_id="CUST-SANDBOX-SND",
            name=request.sender_name,
            country_code=request.sender_country,
            avg_transaction_amount=1500.0,
            expected_monthly_turnover=15000.0,
            risk_score=20.0
        )
        sender_acc = Account(
            account_number=request.sender_account_number,
            customer=sender_cust,
            balance=50000.0,
            status="Active"
        )
    else:
        sender_cust = sender_acc.customer

    if not receiver_acc:
        receiver_cust = Customer(
            customer_id="CUST-SANDBOX-RCV",
            name=request.receiver_name,
            country_code=request.receiver_country,
            avg_transaction_amount=2000.0,
            expected_monthly_turnover=20000.0,
            risk_score=20.0
        )
        receiver_acc = Account(
            account_number=request.receiver_account_number,
            customer=receiver_cust,
            balance=25000.0,
            status="Active"
        )
    else:
        receiver_cust = receiver_acc.customer

    sender_country = db.query(Country).filter(Country.code == request.sender_country).first()
    receiver_country = db.query(Country).filter(Country.code == request.receiver_country).first()

    eval_result = AMLDetectionEngine.evaluate_transaction(
        db=db,
        amount=request.amount,
        sender_account=sender_acc,
        receiver_account=receiver_acc,
        sender_customer=sender_cust,
        receiver_customer=receiver_cust,
        sender_country=sender_country,
        receiver_country=receiver_country,
        tx_type=request.transaction_type or "Wire Transfer",
        tx_timestamp=request.timestamp or datetime.utcnow(),
        create_alert_if_suspicious=False
    )

    return TransactionAnalyzeResponse(
        transaction_id=f"TX-LIVE-{int(datetime.utcnow().timestamp()) % 1000000}",
        risk_score=eval_result["risk_score"],
        risk_level=eval_result["risk_level"],
        is_suspicious=eval_result["is_suspicious"],
        component_scores=eval_result["component_scores"],
        rule_violations=eval_result["rule_violations"],
        risk_indicators=eval_result["risk_indicators"],
        ml_explanation={
            "feature_importances": eval_result["ml_feature_importances"],
            "reasons": eval_result["natural_language_reasons"],
            "statistical_metrics": eval_result["statistical_metrics"]
        },
        network_pattern=eval_result["pattern_detected"],
        recommended_action=eval_result["recommended_action"]
    )

@router.post("/batch")
def analyze_batch_transactions(
    transactions: List[TransactionAnalyzeRequest] = Body(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    results = []
    for tx_req in transactions:
        sender_acc = db.query(Account).filter(Account.account_number == tx_req.sender_account_number).first()
        receiver_acc = db.query(Account).filter(Account.account_number == tx_req.receiver_account_number).first()

        if not sender_acc:
            sender_cust = Customer(
                customer_id="CUST-SANDBOX-SND",
                name=tx_req.sender_name,
                country_code=tx_req.sender_country,
                avg_transaction_amount=1500.0,
                risk_score=20.0
            )
            sender_acc = Account(account_number=tx_req.sender_account_number, customer=sender_cust, balance=50000.0, status="Active")
        else:
            sender_cust = sender_acc.customer

        if not receiver_acc:
            receiver_cust = Customer(
                customer_id="CUST-SANDBOX-RCV",
                name=tx_req.receiver_name,
                country_code=tx_req.receiver_country,
                avg_transaction_amount=2000.0,
                risk_score=20.0
            )
            receiver_acc = Account(account_number=tx_req.receiver_account_number, customer=receiver_cust, balance=25000.0, status="Active")
        else:
            receiver_cust = receiver_acc.customer

        sender_country = db.query(Country).filter(Country.code == tx_req.sender_country).first()
        receiver_country = db.query(Country).filter(Country.code == tx_req.receiver_country).first()

        eval_res = AMLDetectionEngine.evaluate_transaction(
            db=db,
            amount=tx_req.amount,
            sender_account=sender_acc,
            receiver_account=receiver_acc,
            sender_customer=sender_cust,
            receiver_customer=receiver_cust,
            sender_country=sender_country,
            receiver_country=receiver_country,
            tx_type=tx_req.transaction_type or "Wire Transfer"
        )
        results.append({
            "amount": tx_req.amount,
            "sender": tx_req.sender_name,
            "receiver": tx_req.receiver_name,
            "risk_score": eval_res["risk_score"],
            "risk_level": eval_res["risk_level"],
            "is_suspicious": eval_res["is_suspicious"],
            "rules_triggered_count": len(eval_res["rule_violations"]),
            "recommended_action": eval_res["recommended_action"]
        })

    return {
        "total_analyzed": len(results),
        "flagged_count": len([r for r in results if r["is_suspicious"]]),
        "items": results
    }
