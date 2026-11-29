from typing import Tuple
from app.models.customer import RiskLevel
from app.config import settings

class AMLRiskScorer:
    """
    Computes a normalized composite risk score (0 - 100) and risk level tier.
    """

    @staticmethod
    def calculate_composite_score(
        rule_score: float,
        ml_score: float,
        customer_score: float,
        network_score: float,
        geo_score: float
    ) -> Tuple[float, RiskLevel]:
        # Weighted combination
        raw_composite = (
            (rule_score * settings.RULE_WEIGHT) +
            (ml_score * settings.ML_WEIGHT) +
            (customer_score * settings.CUSTOMER_PROFILE_WEIGHT) +
            (network_score * settings.NETWORK_WEIGHT) +
            (geo_score * settings.GEO_WEIGHT)
        )

        # Cap between 0 and 100
        final_score = round(max(0.0, min(100.0, raw_composite)), 1)

        # Determine Risk Level
        if final_score >= 75.0:
            risk_level = RiskLevel.CRITICAL
        elif final_score >= 50.0:
            risk_level = RiskLevel.HIGH
        elif final_score >= 25.0:
            risk_level = RiskLevel.MEDIUM
        else:
            risk_level = RiskLevel.LOW

        return final_score, risk_level
