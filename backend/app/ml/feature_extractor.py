import math
import numpy as np
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from app.models.customer import Customer, Account, Country
from app.models.transaction import Transaction

FEATURE_NAMES = [
    "log_amount",
    "amount_to_baseline_ratio",
    "z_score_amount",
    "turnover_utilization",
    "is_high_risk_sender_country",
    "is_high_risk_receiver_country",
    "is_crypto_tx",
    "is_cash_tx",
    "is_dormant_account",
    "sender_historical_suspicious_count",
    "balance_to_amount_ratio"
]

class AMLFeatureExtractor:
    @staticmethod
    def extract_features(
        amount: float,
        sender_customer: Customer,
        sender_account: Account,
        sender_country: Optional[Country],
        receiver_country: Optional[Country],
        tx_type: str
    ) -> Dict[str, float]:
        # 1. Log Amount
        log_amount = math.log1p(max(1.0, amount))

        # 2. Ratio to customer baseline
        baseline = sender_customer.avg_transaction_amount or 500.0
        ratio_baseline = amount / baseline if baseline > 0 else 1.0

        # 3. Z Score
        std_est = max(baseline * 0.75, 100.0)
        z_score = max(0.0, (amount - baseline) / std_est)

        # 4. Turnover utilization
        monthly_turnover = sender_customer.expected_monthly_turnover or 5000.0
        turnover_util = amount / monthly_turnover if monthly_turnover > 0 else 1.0

        # 5. High Risk Jurisdictions
        is_sender_hr = 1.0 if (sender_country and (sender_country.is_fatf_black or sender_country.is_fatf_grey or sender_country.is_tax_haven)) else 0.0
        is_receiver_hr = 1.0 if (receiver_country and (receiver_country.is_fatf_black or receiver_country.is_fatf_grey or receiver_country.is_tax_haven)) else 0.0

        # 6. Product types
        is_crypto = 1.0 if "Crypto" in tx_type else 0.0
        is_cash = 1.0 if "Cash" in tx_type else 0.0

        # 7. Account Status
        is_dormant = 1.0 if sender_account.status == "Dormant" else 0.0

        # 8. Historical Suspicious Activity
        hist_suspicious = float(sender_customer.suspicious_transaction_count or 0)

        # 9. Balance to Amount Ratio
        balance = sender_account.balance or 0.0
        bal_ratio = balance / amount if amount > 0 else 1.0

        features = {
            "log_amount": round(log_amount, 4),
            "amount_to_baseline_ratio": round(ratio_baseline, 4),
            "z_score_amount": round(z_score, 4),
            "turnover_utilization": round(turnover_util, 4),
            "is_high_risk_sender_country": is_sender_hr,
            "is_high_risk_receiver_country": is_receiver_hr,
            "is_crypto_tx": is_crypto,
            "is_cash_tx": is_cash,
            "is_dormant_account": is_dormant,
            "sender_historical_suspicious_count": hist_suspicious,
            "balance_to_amount_ratio": round(bal_ratio, 4)
        }

        return features

    @staticmethod
    def features_to_vector(features: Dict[str, float]) -> List[float]:
        return [features.get(f, 0.0) for f in FEATURE_NAMES]
