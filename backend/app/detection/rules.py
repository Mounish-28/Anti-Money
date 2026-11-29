from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.transaction import Transaction, TransactionType
from app.models.customer import Customer, Account, Country, RiskLevel
from app.models.alert import AlertRule, AlertSeverity
from app.config import settings

class RuleResult:
    def __init__(
        self,
        rule_code: str,
        rule_name: str,
        category: str,
        severity: str,
        triggered: bool,
        score_impact: float,
        description: str,
        evidence: Dict[str, Any]
    ):
        self.rule_code = rule_code
        self.rule_name = rule_name
        self.category = category
        self.severity = severity
        self.triggered = triggered
        self.score_impact = score_impact
        self.description = description
        self.evidence = evidence

    def to_dict(self) -> Dict[str, Any]:
        return {
            "rule_code": self.rule_code,
            "rule_name": self.rule_name,
            "category": self.category,
            "severity": self.severity,
            "triggered": self.triggered,
            "score_impact": self.score_impact,
            "description": self.description,
            "evidence": self.evidence
        }


class AMLRuleEngine:
    """
    Evaluates individual or batch transactions against active configurable AML rules.
    Supports multi-currency processing including Indian Rupee (INR / ₹), USD ($), EUR (€), etc.
    """

    @staticmethod
    def evaluate(
        db: Session,
        amount: float,
        sender_account: Account,
        receiver_account: Account,
        sender_customer: Customer,
        receiver_customer: Customer,
        sender_country: Optional[Country],
        receiver_country: Optional[Country],
        tx_type: str,
        tx_timestamp: Optional[datetime] = None,
        currency: str = "USD"
    ) -> List[RuleResult]:
        if not tx_timestamp:
            tx_timestamp = datetime.utcnow()

        results: List[RuleResult] = []
        curr_upper = (currency or "USD").upper()
        symbol = "₹" if curr_upper in ["INR", "RUPEE", "RS"] else "$"

        # Normalize amount to USD equivalent for unified rule thresholds
        # Standard conversion rate for evaluation baseline: 1 USD ~ 85.0 INR
        exchange_rate_to_usd = 1.0 / 85.0 if curr_upper in ["INR", "RUPEE", "RS"] else 1.0
        amount_usd = amount * exchange_rate_to_usd

        # Fetch active rules configuration from database if available
        active_rules = {r.rule_code: r for r in db.query(AlertRule).filter(AlertRule.is_active == True).all()}

        # -------------------------------------------------------------
        # Rule 1: Large Transaction Threshold Rule (CTR / PMLA)
        # -------------------------------------------------------------
        rule_def = active_rules.get("RULE_LARGE_AMOUNT")
        threshold_usd = rule_def.parameters.get("threshold", 10000.0) if (rule_def and rule_def.parameters) else 10000.0
        critical_threshold_usd = rule_def.parameters.get("critical_threshold", 50000.0) if (rule_def and rule_def.parameters) else 50000.0

        if amount_usd >= critical_threshold_usd:
            results.append(RuleResult(
                rule_code="RULE_CRITICAL_AMOUNT",
                rule_name="Critical High-Value Transaction",
                category="Threshold",
                severity="Critical",
                triggered=True,
                score_impact=35.0,
                description=f"Transaction amount of {symbol}{amount:,.2f} ({curr_upper}) exceeds critical surveillance threshold.",
                evidence={"amount": amount, "amount_usd": round(amount_usd, 2), "currency": curr_upper}
            ))
        elif amount_usd >= threshold_usd:
            results.append(RuleResult(
                rule_code="RULE_LARGE_AMOUNT",
                rule_name="Large Transaction Reporting Threshold",
                category="Threshold",
                severity="High",
                triggered=True,
                score_impact=20.0,
                description=f"Transaction amount of {symbol}{amount:,.2f} ({curr_upper}) reaches or exceeds mandatory reporting threshold.",
                evidence={"amount": amount, "amount_usd": round(amount_usd, 2), "currency": curr_upper}
            ))

        # -------------------------------------------------------------
        # Rule 2: Structuring / Smurfing Detection
        # -------------------------------------------------------------
        # Check sub-threshold transfers ($8,000 - $9,999 USD equivalent or ₹7,00,000 - ₹9,99,999 INR)
        is_structuring_range = (8000.0 <= amount_usd <= 9999.0)
        recent_structuring_count = 0
        if is_structuring_range:
            window_start = tx_timestamp - timedelta(hours=48)
            recent_sub_threshold = db.query(Transaction).filter(
                Transaction.sender_account_id == sender_account.id,
                Transaction.amount >= (8000.0 / exchange_rate_to_usd),
                Transaction.amount <= (9999.0 / exchange_rate_to_usd),
                Transaction.timestamp >= window_start
            ).count()
            recent_structuring_count = recent_sub_threshold + 1 # include current

            if recent_structuring_count >= 2:
                results.append(RuleResult(
                    rule_code="RULE_STRUCTURING",
                    rule_name="Suspected Structuring / Smurfing Pattern",
                    category="Structuring",
                    severity="Critical",
                    triggered=True,
                    score_impact=40.0,
                    description=f"Identified {recent_structuring_count} sub-threshold transactions ({symbol}{amount:,.2f}) within 48h to avoid mandatory CTR / PMLA limits.",
                    evidence={"sub_threshold_tx_count": recent_structuring_count, "current_amount": amount, "currency": curr_upper, "window_hours": 48}
                ))

        # -------------------------------------------------------------
        # Rule 3: Rapid Velocity / Bursts
        # -------------------------------------------------------------
        velocity_window = tx_timestamp - timedelta(minutes=15)
        recent_tx_count = db.query(Transaction).filter(
            Transaction.sender_account_id == sender_account.id,
            Transaction.timestamp >= velocity_window
        ).count() + 1

        if recent_tx_count >= 4:
            results.append(RuleResult(
                rule_code="RULE_RAPID_VELOCITY",
                rule_name="High-Frequency Rapid Transaction Burst",
                category="Velocity",
                severity="High",
                triggered=True,
                score_impact=30.0,
                description=f"{recent_tx_count} transactions initiated from account {sender_account.account_number} within 15 minutes.",
                evidence={"tx_count_in_15m": recent_tx_count, "account_number": sender_account.account_number}
            ))

        # -------------------------------------------------------------
        # Rule 4: High-Risk / Sanctioned Jurisdiction
        # -------------------------------------------------------------
        is_geo_flagged = False
        geo_reasons = []
        
        for c, role in [(sender_country, "Sender"), (receiver_country, "Receiver")]:
            if c:
                if c.is_fatf_black:
                    is_geo_flagged = True
                    geo_reasons.append(f"{role} country ({c.name}) is on FATF Black List / Sanctioned")
                elif c.is_fatf_grey:
                    is_geo_flagged = True
                    geo_reasons.append(f"{role} country ({c.name}) is on FATF Grey List")
                elif c.is_tax_haven:
                    is_geo_flagged = True
                    geo_reasons.append(f"{role} country ({c.name}) is classified as a High-Risk Offshore Secrecy Haven")

        if is_geo_flagged:
            severity = "Critical" if any("FATF Black" in r for r in geo_reasons) else "High"
            results.append(RuleResult(
                rule_code="RULE_HIGH_RISK_GEO",
                rule_name="High-Risk Jurisdiction or Tax Haven Corridor",
                category="Geography",
                severity=severity,
                triggered=True,
                score_impact=35.0 if severity == "Critical" else 22.0,
                description="; ".join(geo_reasons),
                evidence={"jurisdictions": geo_reasons, "sender_country": sender_account.customer.country_code if sender_account.customer else "UNK"}
            ))

        # -------------------------------------------------------------
        # Rule 5: Sudden Spike Above Customer Baseline
        # -------------------------------------------------------------
        baseline_avg = sender_customer.avg_transaction_amount or 1000.0
        if baseline_avg > 0 and amount >= (baseline_avg * 3.5) and amount_usd > 5000.0:
            multiplier = round(amount / baseline_avg, 1)
            results.append(RuleResult(
                rule_code="RULE_VOLUME_SPIKE",
                rule_name="Sudden Spike Above Historical Baseline",
                category="Behavioral",
                severity="Medium" if multiplier < 6 else "High",
                triggered=True,
                score_impact=18.0 if multiplier < 6 else 28.0,
                description=f"Transaction amount ({symbol}{amount:,.2f}) is {multiplier}x the customer's historical baseline average ({symbol}{baseline_avg:,.2f}).",
                evidence={"multiplier": multiplier, "customer_baseline": baseline_avg, "amount": amount, "currency": curr_upper}
            ))

        # -------------------------------------------------------------
        # Rule 6: Dormant Account Sudden High-Value Transfer
        # -------------------------------------------------------------
        if sender_account.status == "Dormant" and amount_usd > 3000.0:
            results.append(RuleResult(
                rule_code="RULE_DORMANT_ACTIVATION",
                rule_name="Sudden Activation of Dormant Account",
                category="Behavioral",
                severity="High",
                triggered=True,
                score_impact=25.0,
                description=f"Account {sender_account.account_number} was marked Dormant but suddenly transacted {symbol}{amount:,.2f} ({curr_upper}).",
                evidence={"account_status": sender_account.status, "amount": amount, "currency": curr_upper}
            ))

        # -------------------------------------------------------------
        # Rule 7: Crypto or MSB Off-Ramp
        # -------------------------------------------------------------
        if tx_type in [TransactionType.CRYPTO_PURCHASE.value, "Crypto Purchase"] and amount_usd > 7000.0:
            results.append(RuleResult(
                rule_code="RULE_CRYPTO_HIGH_VALUE",
                rule_name="High-Value Unregulated Crypto Outflow",
                category="Product",
                severity="High",
                triggered=True,
                score_impact=22.0,
                description=f"High-value cryptocurrency outflow of {symbol}{amount:,.2f} ({curr_upper}) detected.",
                evidence={"tx_type": tx_type, "amount": amount, "currency": curr_upper}
            ))

        return results
