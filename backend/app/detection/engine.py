from datetime import datetime
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session

from app.models.transaction import Transaction, TransactionStatus, TransactionType
from app.models.customer import Customer, Account, Country, RiskLevel
from app.models.alert import Alert, AlertSeverity, AlertStatus
from app.detection.rules import AMLRuleEngine
from app.detection.statistical import StatisticalAnomalyDetector
from app.ml.feature_extractor import AMLFeatureExtractor
from app.ml.model import aml_ml_model
from app.ml.explainability import AMLExplainabilityEngine
from app.detection.scorer import AMLRiskScorer

class AMLDetectionEngine:
    """
    Master Detection Pipeline coordinating Rules, Statistical Outliers, ML, XAI, and Scorer.
    """

    @classmethod
    def evaluate_transaction(
        cls,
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
        create_alert_if_suspicious: bool = False,
        currency: str = "USD"
    ) -> Dict[str, Any]:
        if not tx_timestamp:
            tx_timestamp = datetime.utcnow()

        curr_upper = (currency or "USD").upper()
        symbol = "₹" if curr_upper in ["INR", "RUPEE", "RS"] else "$"

        # 1. Rule Engine Evaluation
        rule_results = AMLRuleEngine.evaluate(
            db=db,
            amount=amount,
            sender_account=sender_account,
            receiver_account=receiver_account,
            sender_customer=sender_customer,
            receiver_customer=receiver_customer,
            sender_country=sender_country,
            receiver_country=receiver_country,
            tx_type=tx_type,
            tx_timestamp=tx_timestamp,
            currency=curr_upper
        )
        triggered_rules = [r.to_dict() for r in rule_results if r.triggered]
        rule_score = min(100.0, sum(r.score_impact for r in rule_results if r.triggered))

        # 2. Statistical Anomaly Detection
        stat_metrics = StatisticalAnomalyDetector.calculate_statistical_metrics(
            db=db,
            amount=amount,
            sender_customer=sender_customer,
            sender_account=sender_account
        )

        # Normalize amount to USD for ML baseline if INR
        amount_usd_for_ml = amount / 85.0 if curr_upper in ["INR", "RUPEE", "RS"] else amount

        # 3. ML Feature Extraction & Inference
        features = AMLFeatureExtractor.extract_features(
            amount=amount_usd_for_ml,
            sender_customer=sender_customer,
            sender_account=sender_account,
            sender_country=sender_country,
            receiver_country=receiver_country,
            tx_type=tx_type
        )
        ml_score, raw_decision, is_outlier = aml_ml_model.predict(features)

        # 4. Customer Baseline Risk Score
        customer_score = float(sender_customer.risk_score or 15.0)

        # 5. Network Risk Score (based on accounts connections/shell flag)
        network_score = 15.0
        if getattr(sender_account, "is_shell_suspect", 0) or getattr(receiver_account, "is_shell_suspect", 0):
            network_score = 80.0
        elif (getattr(sender_customer, "suspicious_transaction_count", 0) or 0) > 0:
            network_score = 45.0

        # Check topology pattern
        pattern_detected = None
        for r in triggered_rules:
            if "Structuring" in r.get("rule_name", ""):
                pattern_detected = "Structuring / Smurfing"
            elif "Circular" in r.get("rule_name", ""):
                pattern_detected = "Circular Flow"
            elif "Burst" in r.get("rule_name", ""):
                pattern_detected = "Rapid Velocity Burst"

        # 6. Geographic Risk Score
        geo_score = 10.0
        if (sender_country and sender_country.is_fatf_black) or (receiver_country and receiver_country.is_fatf_black):
            geo_score = 95.0
        elif (sender_country and sender_country.is_fatf_grey) or (receiver_country and receiver_country.is_fatf_grey):
            geo_score = 65.0
        elif (sender_country and sender_country.is_tax_haven) or (receiver_country and receiver_country.is_tax_haven):
            geo_score = 60.0

        # 7. Normalized Composite Score (0 - 100)
        final_risk_score, final_risk_level = AMLRiskScorer.calculate_composite_score(
            rule_score=rule_score,
            ml_score=ml_score,
            customer_score=customer_score,
            network_score=network_score,
            geo_score=geo_score
        )

        # 8. Explainable AI Analysis
        xai_data = AMLExplainabilityEngine.generate_explanations(
            amount=amount,
            features=features,
            ml_score=ml_score,
            rule_violations=triggered_rules,
            graph_pattern=pattern_detected
        )

        is_suspicious = final_risk_score >= 50.0 or len(triggered_rules) > 0

        # Optional Alert Generation
        alert_obj = None
        if create_alert_if_suspicious and is_suspicious:
            severity = AlertSeverity.CRITICAL if final_risk_score >= 75.0 else AlertSeverity.HIGH
            alert_obj = Alert(
                alert_id=f"ALT-{int(datetime.utcnow().timestamp()) % 1000000}",
                customer_id=sender_customer.id,
                alert_type=pattern_detected or (triggered_rules[0]["rule_name"] if triggered_rules else "High Risk Anomaly"),
                description=f"Transaction of {symbol}{amount:,.2f} ({curr_upper}) flagged with composite risk score of {final_risk_score}/100. Key driver: {xai_data['natural_language_reasons'][0]}",
                severity=severity,
                risk_score=final_risk_score,
                status=AlertStatus.NEW,
                evidence_summary={
                    "rule_violations": triggered_rules,
                    "ml_score": ml_score,
                    "features": features,
                    "currency": curr_upper,
                    "reasons": xai_data["natural_language_reasons"]
                }
            )

        # Recommended Action
        if final_risk_level == RiskLevel.CRITICAL:
            recommended_action = "IMMEDIATE_BLOCK_AND_ESCALATE"
        elif final_risk_level == RiskLevel.HIGH:
            recommended_action = "OPEN_INVESTIGATION_CASE"
        elif final_risk_level == RiskLevel.MEDIUM:
            recommended_action = "ENHANCED_MONITORING"
        else:
            recommended_action = "APPROVE_TRANSACTION"

        return {
            "risk_score": final_risk_score,
            "risk_level": final_risk_level.value,
            "is_suspicious": is_suspicious,
            "pattern_detected": pattern_detected,
            "recommended_action": recommended_action,
            "component_scores": {
                "rule_score": round(rule_score, 1),
                "ml_score": round(ml_score, 1),
                "customer_score": round(customer_score, 1),
                "network_score": round(network_score, 1),
                "geo_score": round(geo_score, 1)
            },
            "statistical_metrics": stat_metrics,
            "rule_violations": triggered_rules,
            "risk_indicators": xai_data["risk_indicators"],
            "ml_feature_importances": xai_data["feature_importances"],
            "natural_language_reasons": xai_data["natural_language_reasons"],
            "alert_obj": alert_obj
        }
