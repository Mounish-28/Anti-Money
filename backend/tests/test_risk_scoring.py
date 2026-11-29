from app.detection.scorer import AMLRiskScorer
from app.models.customer import RiskLevel

def test_risk_scoring_bands():
    # Low score
    score_low, level_low = AMLRiskScorer.calculate_composite_score(
        rule_score=0.0, ml_score=15.0, customer_score=10.0, network_score=10.0, geo_score=10.0
    )
    assert score_low < 25.0
    assert level_low == RiskLevel.LOW

    # Medium score
    score_med, level_med = AMLRiskScorer.calculate_composite_score(
        rule_score=35.0, ml_score=40.0, customer_score=30.0, network_score=25.0, geo_score=20.0
    )
    assert 25.0 <= score_med < 50.0
    assert level_med == RiskLevel.MEDIUM

    # High score
    score_high, level_high = AMLRiskScorer.calculate_composite_score(
        rule_score=65.0, ml_score=60.0, customer_score=50.0, network_score=50.0, geo_score=40.0
    )
    assert 50.0 <= score_high < 75.0
    assert level_high == RiskLevel.HIGH

    # Critical score
    score_crit, level_crit = AMLRiskScorer.calculate_composite_score(
        rule_score=95.0, ml_score=90.0, customer_score=85.0, network_score=90.0, geo_score=80.0
    )
    assert score_crit >= 75.0
    assert level_crit == RiskLevel.CRITICAL
