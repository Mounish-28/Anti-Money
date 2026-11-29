import numpy as np
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session
from app.models.customer import Customer, Account
from app.models.transaction import Transaction

class StatisticalAnomalyDetector:
    """
    Computes statistical deviation scores against individual baseline and peer distributions.
    """

    @staticmethod
    def calculate_statistical_metrics(
        db: Session,
        amount: float,
        sender_customer: Customer,
        sender_account: Account
    ) -> Dict[str, Any]:
        # Customer historical baseline
        avg_amount = sender_customer.avg_transaction_amount or 500.0
        # Estimated standard deviation (approx 65% of mean for financial distributions or calculated)
        std_amount = max(avg_amount * 0.75, 100.0)
        
        # Calculate amount Z-Score
        z_score = (amount - avg_amount) / std_amount if std_amount > 0 else 0.0
        z_score = max(0.0, float(z_score))

        # Deviation factor
        deviation_ratio = amount / avg_amount if avg_amount > 0 else 1.0

        # Outgoing vs Incoming volume ratio
        # Retrieve customer accounts total volume
        outgoing_vol = sender_customer.total_volume or 1.0
        expected_monthly = sender_customer.expected_monthly_turnover or 5000.0
        
        turnover_utilization = amount / expected_monthly if expected_monthly > 0 else 1.0

        # Normalized Statistical Anomaly Score (0 - 100)
        stat_score = 0.0
        if z_score > 4.0:
            stat_score += 45.0
        elif z_score > 2.5:
            stat_score += 30.0
        elif z_score > 1.5:
            stat_score += 15.0

        if deviation_ratio > 5.0:
            stat_score += 35.0
        elif deviation_ratio > 3.0:
            stat_score += 20.0
        elif deviation_ratio > 2.0:
            stat_score += 10.0

        if turnover_utilization > 2.0:
            stat_score += 20.0
        elif turnover_utilization > 1.0:
            stat_score += 10.0

        stat_score = min(100.0, max(0.0, stat_score))

        return {
            "z_score": round(z_score, 2),
            "deviation_ratio": round(deviation_ratio, 2),
            "customer_avg": round(avg_amount, 2),
            "turnover_utilization": round(turnover_utilization, 2),
            "statistical_anomaly_score": round(stat_score, 1)
        }
