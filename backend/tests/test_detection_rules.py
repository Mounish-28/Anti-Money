from datetime import datetime, timedelta
import pytest
from app.models.customer import Customer, Account, Country, CustomerType, KYCStatus
from app.detection.rules import AMLRuleEngine

def test_large_amount_threshold_rule(db_session):
    sender_country = db_session.query(Country).filter(Country.code == "USA").first()
    receiver_country = db_session.query(Country).filter(Country.code == "GBR").first()

    sender_cust = Customer(
        customer_id="CUST-TEST-1", name="Test Sender", customer_type=CustomerType.INDIVIDUAL,
        country_code="USA", kyc_status=KYCStatus.VERIFIED, avg_transaction_amount=500.0, expected_monthly_turnover=5000.0
    )
    receiver_cust = Customer(
        customer_id="CUST-TEST-2", name="Test Receiver", customer_type=CustomerType.INDIVIDUAL,
        country_code="GBR", kyc_status=KYCStatus.VERIFIED, avg_transaction_amount=500.0, expected_monthly_turnover=5000.0
    )
    sender_acc = Account(account_number="ACC-TEST-1", customer=sender_cust, balance=100000.0)
    receiver_acc = Account(account_number="ACC-TEST-2", customer=receiver_cust, balance=50000.0)

    # Test amount > 10,000 threshold
    rules = AMLRuleEngine.evaluate(
        db=db_session,
        amount=15000.0,
        sender_account=sender_acc,
        receiver_account=receiver_acc,
        sender_customer=sender_cust,
        receiver_customer=receiver_cust,
        sender_country=sender_country,
        receiver_country=receiver_country,
        tx_type="Wire Transfer"
    )

    rule_codes = [r.rule_code for r in rules if r.triggered]
    assert "RULE_LARGE_AMOUNT" in rule_codes

def test_high_risk_geo_rule(db_session):
    panama_country = db_session.query(Country).filter(Country.code == "PAN").first()
    usa_country = db_session.query(Country).filter(Country.code == "USA").first()

    sender_cust = Customer(customer_id="CUST-T3", name="Panama Corp", country_code="PAN", kyc_status=KYCStatus.VERIFIED)
    receiver_cust = Customer(customer_id="CUST-T4", name="US Recipient", country_code="USA", kyc_status=KYCStatus.VERIFIED)
    sender_acc = Account(account_number="ACC-PAN-1", customer=sender_cust, balance=50000.0)
    receiver_acc = Account(account_number="ACC-US-1", customer=receiver_cust, balance=25000.0)

    rules = AMLRuleEngine.evaluate(
        db=db_session,
        amount=5000.0,
        sender_account=sender_acc,
        receiver_account=receiver_acc,
        sender_customer=sender_cust,
        receiver_customer=receiver_cust,
        sender_country=panama_country,
        receiver_country=usa_country,
        tx_type="International Transfer"
    )

    rule_codes = [r.rule_code for r in rules if r.triggered]
    assert "RULE_HIGH_RISK_GEO" in rule_codes
