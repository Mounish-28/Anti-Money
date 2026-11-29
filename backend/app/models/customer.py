import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Enum, ForeignKey, Text, JSON, Index
from sqlalchemy.orm import relationship
from app.database import Base

class CustomerType(str, enum.Enum):
    INDIVIDUAL = "Individual"
    CORPORATE = "Corporate"
    MSB = "Money Services Business"
    TRUST = "Trust / Fund"

class KYCStatus(str, enum.Enum):
    VERIFIED = "Verified"
    PENDING = "Pending"
    ENHANCED_DUE_DILIGENCE = "Enhanced Due Diligence"
    EXPIRED = "Expired"
    SUSPENDED = "Suspended"

class RiskLevel(str, enum.Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"

class Country(Base):
    __tablename__ = "countries"

    code = Column(String(3), primary_key=True)  # ISO 3166-1 alpha-3 or alpha-2 (e.g. USA, IND, GBR, PAN, IRN)
    name = Column(String(100), nullable=False)
    is_fatf_grey = Column(Integer, default=0)    # 1 if FATF Grey list
    is_fatf_black = Column(Integer, default=0)   # 1 if FATF Black list (Sanctioned)
    is_tax_haven = Column(Integer, default=0)
    base_risk_score = Column(Float, default=10.0)

class Customer(Base):
    __tablename__ = "customers"

    id = Column(Integer, primary_key=True, index=True)
    customer_id = Column(String(50), unique=True, index=True, nullable=False) # e.g. "CUST-10492"
    name = Column(String(255), nullable=False, index=True)
    customer_type = Column(Enum(CustomerType), default=CustomerType.INDIVIDUAL, nullable=False)
    email = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    country_code = Column(String(3), ForeignKey("countries.code"), nullable=False, index=True)
    kyc_status = Column(Enum(KYCStatus), default=KYCStatus.VERIFIED, nullable=False)
    
    # Financial profile & baseline
    occupation_industry = Column(String(100), nullable=True)
    expected_monthly_turnover = Column(Float, default=5000.0)
    avg_transaction_amount = Column(Float, default=0.0)
    total_volume = Column(Float, default=0.0)
    transaction_count = Column(Integer, default=0)
    suspicious_transaction_count = Column(Integer, default=0)
    
    # Risk Scores
    risk_score = Column(Float, default=15.0, index=True)  # 0 to 100
    risk_level = Column(Enum(RiskLevel), default=RiskLevel.LOW, index=True)
    
    # Behavioral Metadata JSON
    behavioral_profile = Column(JSON, nullable=True)  # normal_range, frequency, counterparties summary
    
    created_at = Column(DateTime, default=datetime.utcnow)
    last_activity = Column(DateTime, default=datetime.utcnow)

    # Relationships
    accounts = relationship("Account", back_populates="customer", cascade="all, delete-orphan")
    country = relationship("Country")
    alerts = relationship("Alert", back_populates="customer")
    investigations = relationship("InvestigationCase", back_populates="customer")

    __table_args__ = (
        Index("idx_cust_risk_suspect", "risk_score", "suspicious_transaction_count"),
        Index("idx_cust_country_risk", "country_code", "risk_level"),
    )

class Account(Base):
    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    account_number = Column(String(50), unique=True, index=True, nullable=False)
    customer_id = Column(Integer, ForeignKey("customers.id"), nullable=False, index=True)
    account_type = Column(String(50), default="Checking")  # Checking, Savings, Business, Crypto-Wallet
    currency = Column(String(3), default="USD", index=True)
    balance = Column(Float, default=0.0)
    status = Column(String(20), default="Active") # Active, Frozen, Dormant, Closed
    is_shell_suspect = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    customer = relationship("Customer", back_populates="accounts")
    outgoing_transactions = relationship("Transaction", foreign_keys="[Transaction.sender_account_id]", back_populates="sender_account")
    incoming_transactions = relationship("Transaction", foreign_keys="[Transaction.receiver_account_id]", back_populates="receiver_account")
