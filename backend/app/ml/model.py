import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from typing import Dict, Any, List, Tuple
from app.ml.feature_extractor import FEATURE_NAMES, AMLFeatureExtractor

class AMLAnomalyModel:
    """
    Trained Isolation Forest ML Anomaly Detection model for financial crime detection.
    """

    def __init__(self):
        self.model_version = "v1.4-isoforest"
        self.scaler = StandardScaler()
        self.iso_forest = IsolationForest(
            n_estimators=100,
            contamination=0.06, # ~6% synthetic anomaly baseline
            random_state=42
        )
        self._is_trained = False
        self._fit_initial_baseline()

    def _fit_initial_baseline(self):
        """
        Fits a synthetic normative financial baseline to initialize the model.
        """
        np.random.seed(42)
        n_samples = 1500
        
        # Simulated normal banking transactions
        normal_data = np.zeros((n_samples, len(FEATURE_NAMES)))
        # log_amount: normal distribution mean ~6.5 ($665), std 1.2
        normal_data[:, 0] = np.random.normal(6.5, 1.2, n_samples)
        # amount_to_baseline_ratio: centered at 1.0, std 0.4
        normal_data[:, 1] = np.clip(np.random.normal(1.0, 0.4, n_samples), 0.1, 3.0)
        # z_score: ~ 0.5 - 1.2
        normal_data[:, 2] = np.clip(np.random.exponential(0.8, n_samples), 0.0, 2.5)
        # turnover_util: ~ 0.1 - 0.5
        normal_data[:, 3] = np.clip(np.random.beta(2, 5, n_samples), 0.01, 1.2)
        # is_high_risk_sender_country: ~ 3%
        normal_data[:, 4] = np.random.choice([0.0, 1.0], size=n_samples, p=[0.97, 0.03])
        # is_high_risk_receiver_country: ~ 3%
        normal_data[:, 5] = np.random.choice([0.0, 1.0], size=n_samples, p=[0.97, 0.03])
        # is_crypto: ~ 4%
        normal_data[:, 6] = np.random.choice([0.0, 1.0], size=n_samples, p=[0.96, 0.04])
        # is_cash: ~ 15%
        normal_data[:, 7] = np.random.choice([0.0, 1.0], size=n_samples, p=[0.85, 0.15])
        # is_dormant: ~ 2%
        normal_data[:, 8] = np.random.choice([0.0, 1.0], size=n_samples, p=[0.98, 0.02])
        # hist_suspicious: mostly 0
        normal_data[:, 9] = np.random.choice([0.0, 1.0, 2.0], size=n_samples, p=[0.95, 0.04, 0.01])
        # balance_to_amount_ratio: ~ 2.0 to 10.0
        normal_data[:, 10] = np.clip(np.random.normal(5.0, 2.0, n_samples), 0.5, 20.0)

        # Train scaler and isolation forest
        scaled_data = self.scaler.fit_transform(normal_data)
        self.iso_forest.fit(scaled_data)
        self._is_trained = True

    def predict(self, feature_dict: Dict[str, float]) -> Tuple[float, float, bool]:
        """
        Takes raw feature dictionary and returns:
        (anomaly_score [0..100], raw_decision_score, is_outlier)
        """
        vec = AMLFeatureExtractor.features_to_vector(feature_dict)
        X = np.array([vec])
        X_scaled = self.scaler.transform(X)

        # Decision function: lower values mean more anomalous. (Ranges roughly -0.5 to +0.5)
        raw_score = float(self.iso_forest.decision_function(X_scaled)[0])
        is_outlier = bool(self.iso_forest.predict(X_scaled)[0] == -1)

        # Convert raw decision score into intuitive 0 - 100 anomaly risk score
        # raw_score ~ +0.2 -> 10 (Very normal), raw_score ~ -0.2 -> 85 (High anomaly)
        normalized_score = max(0.0, min(100.0, (0.25 - raw_score) * 160.0))

        # Adjust score if strong outlier indicators are present
        if feature_dict.get("is_high_risk_sender_country", 0) > 0 or feature_dict.get("is_high_risk_receiver_country", 0) > 0:
            normalized_score = max(normalized_score, 45.0)

        if feature_dict.get("amount_to_baseline_ratio", 1.0) > 4.0:
            normalized_score = max(normalized_score, 50.0)

        if feature_dict.get("sender_historical_suspicious_count", 0) > 1:
            normalized_score = max(normalized_score, 55.0)

        return round(normalized_score, 1), round(raw_score, 4), is_outlier

# Singleton instance for inference
aml_ml_model = AMLAnomalyModel()
