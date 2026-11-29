from typing import Dict, Any, List
from app.schemas.transaction import RiskIndicator

class AMLExplainabilityEngine:
    """
    Translates ML features, rule activations, and graph topology into human-interpretable risk explanations.
    """

    @staticmethod
    def generate_explanations(
        amount: float,
        features: Dict[str, float],
        ml_score: float,
        rule_violations: List[Dict[str, Any]],
        graph_pattern: str = None
    ) -> Dict[str, Any]:
        indicators: List[RiskIndicator] = []
        feature_importances: Dict[str, float] = {}

        # 1. Baseline Multiplier Reason
        ratio = features.get("amount_to_baseline_ratio", 1.0)
        if ratio >= 3.0:
            imp = min(0.35, (ratio - 1.0) * 0.05)
            feature_importances["Amount vs Customer Baseline"] = round(imp, 2)
            indicators.append(RiskIndicator(
                indicator="Unusually Large Transaction",
                severity="High" if ratio >= 5.0 else "Medium",
                description=f"Transaction amount is {ratio:.1f}x the customer's historical 30-day baseline average.",
                confidence_score=0.92,
                contribution=round(imp * 100, 1)
            ))

        # 2. Velocity / Burst Reason
        z_score = features.get("z_score_amount", 0.0)
        if z_score >= 2.5:
            imp = 0.20
            feature_importances["Statistical Z-Score Deviation"] = imp
            indicators.append(RiskIndicator(
                indicator="Statistical Outlier Magnitude",
                severity="High" if z_score > 3.5 else "Medium",
                description=f"Amount statistical Z-Score (+{z_score:.1f}σ) represents a significant outlier from peer distributions.",
                confidence_score=0.88,
                contribution=20.0
            ))

        # 3. High Risk Jurisdiction
        if features.get("is_high_risk_sender_country", 0) > 0 or features.get("is_high_risk_receiver_country", 0) > 0:
            feature_importances["Sanctioned/FATF Jurisdiction"] = 0.25
            indicators.append(RiskIndicator(
                indicator="High-Risk Jurisdiction",
                severity="Critical" if features.get("is_high_risk_sender_country", 0) > 0 else "High",
                description="Cross-border transfer involves a FATF Grey/Black listed or high-risk offshore secrecy haven.",
                confidence_score=0.95,
                contribution=25.0
            ))

        # 4. Dormant Account Spike
        if features.get("is_dormant_account", 0) > 0:
            feature_importances["Dormant Account Reactivation"] = 0.18
            indicators.append(RiskIndicator(
                indicator="Dormant Account Reactivation",
                severity="High",
                description="Sudden large monetary movement through an account inactive for over 180 days.",
                confidence_score=0.86,
                contribution=18.0
            ))

        # 5. Crypto / High Risk Channel
        if features.get("is_crypto_tx", 0) > 0:
            feature_importances["Cryptocurrency Off-Ramp"] = 0.15
            indicators.append(RiskIndicator(
                indicator="Unregulated Digital Asset Outflow",
                severity="Medium",
                description="High-velocity transfer routed directly to unregulated digital currency wallet.",
                confidence_score=0.84,
                contribution=15.0
            ))

        # 6. Graph Network Patterns
        if graph_pattern:
            feature_importances[f"Graph Pattern: {graph_pattern}"] = 0.30
            indicators.append(RiskIndicator(
                indicator=f"Network Topology: {graph_pattern}",
                severity="Critical" if "Circular" in graph_pattern or "Structuring" in graph_pattern else "High",
                description=f"Transaction is an active edge in a detected {graph_pattern} laundering topology.",
                confidence_score=0.96,
                contribution=30.0
            ))

        # 7. Add direct rule violations
        for rv in rule_violations:
            rule_name = rv.get("rule_name", "Rule Violation")
            # Avoid duplicate indicators
            if not any(ind.indicator == rule_name for ind in indicators):
                indicators.append(RiskIndicator(
                    indicator=rule_name,
                    severity=rv.get("severity", "High"),
                    description=rv.get("description", "Rule triggered"),
                    confidence_score=0.94,
                    contribution=float(rv.get("score_impact", 20.0))
                ))
                feature_importances[rule_name] = round(float(rv.get("score_impact", 20.0)) / 100.0, 2)

        # Default normal indicator if clean
        if not indicators:
            indicators.append(RiskIndicator(
                indicator="Normal Transaction Profile",
                severity="Low",
                description="Transaction attributes align with historical baseline and peer financial patterns.",
                confidence_score=0.98,
                contribution=0.0
            ))
            feature_importances["Baseline Normalcy"] = 0.95

        # Format natural language bullet reasons
        natural_language_reasons = [
            f"+ {ind.description}" for ind in indicators if ind.severity in ["Medium", "High", "Critical"]
        ]
        if not natural_language_reasons:
            natural_language_reasons = ["+ Transaction is consistent with standard account behavioral history."]

        return {
            "risk_indicators": [ind.model_dump() for ind in indicators],
            "feature_importances": feature_importances,
            "natural_language_reasons": natural_language_reasons
        }
