from app.ml.feature_extractor import AMLFeatureExtractor, FEATURE_NAMES
from app.ml.model import aml_ml_model
from app.ml.explainability import AMLExplainabilityEngine
from app.models.customer import Customer, Account, Country

def test_feature_extraction():
    cust = Customer(
        customer_id="CUST-ML-1", name="ML Test User", avg_transaction_amount=1000.0,
        expected_monthly_turnover=10000.0, suspicious_transaction_count=2
    )
    acc = Account(account_number="ACC-ML-1", balance=50000.0, status="Active")
    c_us = Country(code="USA", name="United States", is_fatf_black=0, is_fatf_grey=0, is_tax_haven=0)
    c_pan = Country(code="PAN", name="Panama", is_fatf_black=0, is_fatf_grey=1, is_tax_haven=1)

    features = AMLFeatureExtractor.extract_features(
        amount=12000.0,
        sender_customer=cust,
        sender_account=acc,
        sender_country=c_us,
        receiver_country=c_pan,
        tx_type="Wire Transfer"
    )

    assert "log_amount" in features
    assert features["amount_to_baseline_ratio"] == 12.0
    assert features["is_high_risk_receiver_country"] == 1.0

def test_ml_model_prediction():
    # Normal transaction features
    normal_features = {
        "log_amount": 6.2,
        "amount_to_baseline_ratio": 1.0,
        "z_score_amount": 0.5,
        "turnover_utilization": 0.2,
        "is_high_risk_sender_country": 0.0,
        "is_high_risk_receiver_country": 0.0,
        "is_crypto_tx": 0.0,
        "is_cash_tx": 0.0,
        "is_dormant_account": 0.0,
        "sender_historical_suspicious_count": 0.0,
        "balance_to_amount_ratio": 5.0
    }
    score, raw, is_outlier = aml_ml_model.predict(normal_features)
    assert score < 40.0

    # Anomalous transaction features
    anomalous_features = {
        "log_amount": 11.5,
        "amount_to_baseline_ratio": 8.5,
        "z_score_amount": 4.5,
        "turnover_utilization": 2.5,
        "is_high_risk_sender_country": 1.0,
        "is_high_risk_receiver_country": 1.0,
        "is_crypto_tx": 1.0,
        "is_cash_tx": 0.0,
        "is_dormant_account": 1.0,
        "sender_historical_suspicious_count": 3.0,
        "balance_to_amount_ratio": 0.1
    }
    score_anom, raw_anom, is_outlier_anom = aml_ml_model.predict(anomalous_features)
    assert score_anom >= 50.0

def test_explainable_ai():
    features = {
        "amount_to_baseline_ratio": 5.2,
        "z_score_amount": 3.8,
        "is_high_risk_sender_country": 1.0,
        "is_crypto_tx": 1.0
    }
    xai = AMLExplainabilityEngine.generate_explanations(
        amount=50000.0,
        features=features,
        ml_score=85.0,
        rule_violations=[{"rule_name": "Structuring Detection", "severity": "Critical", "score_impact": 40.0}]
    )

    assert "risk_indicators" in xai
    assert "feature_importances" in xai
    assert "natural_language_reasons" in xai
    assert len(xai["natural_language_reasons"]) > 0
