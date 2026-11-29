import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Enum, ForeignKey, Text, JSON, Index
from sqlalchemy.orm import relationship
from app.database import Base
from app.models.customer import RiskLevel

class TransactionType(str, enum.Enum):
    WIRE_TRANSFER = "Wire Transfer"
    ACH = "ACH"
    CASH_DEPOSIT = "Cash Deposit"
    CASH_WITHDRAWAL = "Cash Withdrawal"
    INTERNATIONAL_TRANSFER = "International Transfer"
    CRYPTO_PURCHASE = "Crypto Purchase"
    INTERNAL_TRANSFER = "Internal Transfer"

class TransactionStatus(str, enum.Enum):
    COMPLETED = "Completed"
    FLAGGED = "Flagged"
    UNDER_REVIEW = "Under Review"
    BLOCKED = "Blocked"
    REVERSED = "Reversed"

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. "TX-948291"
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    amount = Column(Float, nullable=False, index=True)
    currency = Column(String(3), default="USD", index=True)
    
    sender_account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False, index=True)
    receiver_account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False, index=True)
    
    sender_name = Column(String(255), nullable=False)
    receiver_name = Column(String(255), nullable=False)
    sender_country = Column(String(3), nullable=False, index=True)
    receiver_country = Column(String(3), nullable=False, index=True)
    
    transaction_type = Column(Enum(TransactionType), default=TransactionType.WIRE_TRANSFER, nullable=False, index=True)
    status = Column(Enum(TransactionStatus), default=TransactionStatus.COMPLETED, nullable=False, index=True)
    
    # Risk calculation fields
    risk_score = Column(Float, default=10.0, index=True)  # 0 to 100
    risk_level = Column(Enum(RiskLevel), default=RiskLevel.LOW, index=True)
    
    # Multi-component scores
    rule_score = Column(Float, default=0.0)
    ml_score = Column(Float, default=0.0)
    customer_score = Column(Float, default=0.0)
    network_score = Column(Float, default=0.0)
    geo_score = Column(Float, default=0.0)
    
    # Flags & XAI details (JSON)
    rule_violations = Column(JSON, nullable=True) # list of triggered rules & details
    risk_indicators = Column(JSON, nullable=True) # Explainable AI key drivers
    ml_feature_importances = Column(JSON, nullable=True) # SHAP / feature weights
    pattern_detected = Column(String(100), nullable=True) # e.g. "Structuring", "Circular Transfer", "Fan-In"

    # Relationships
    sender_account = relationship("Account", foreign_keys=[sender_account_id], back_populates="outgoing_transactions")
    receiver_account = relationship("Account", foreign_keys=[receiver_account_id], back_populates="incoming_transactions")
    alerts = relationship("Alert", back_populates="transaction")
    parties = relationship("TransactionParty", back_populates="transaction", cascade="all, delete-orphan")

    __table_args__ = (
        Index("idx_tx_time_risk", "timestamp", "risk_score"),
        Index("idx_tx_country_pair", "sender_country", "receiver_country"),
        Index("idx_tx_parties_pair", "sender_account_id", "receiver_account_id"),
        Index("idx_tx_type_status_risk", "transaction_type", "status", "risk_score"),
    )

class TransactionParty(Base):
    __tablename__ = "transaction_parties"

    id = Column(Integer, primary_key=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.id"), nullable=False, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False, index=True)
    role = Column(String(20), nullable=False) # "SENDER", "RECEIVER", "INTERMEDIARY"
    jurisdiction = Column(String(3), nullable=False)

    transaction = relationship("Transaction", back_populates="parties")
    account = relationship("Account")
