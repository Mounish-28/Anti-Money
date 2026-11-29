import random
import string
from datetime import datetime, timedelta
from typing import List
from sqlalchemy.orm import Session

from app.database import engine, Base
from app.core.security import get_password_hash
from app.models.user import User, UserRole, AuditLog
from app.models.customer import Customer, Account, Country, CustomerType, KYCStatus, RiskLevel
from app.models.transaction import Transaction, TransactionParty, TransactionType, TransactionStatus
from app.models.alert import Alert, AlertRule, AlertSeverity, AlertStatus, AnalystFeedback, FeedbackDisposition
from app.models.investigation import InvestigationCase, CaseNote, CaseStatus
from app.models.ml_model import MLModelRegistry

# Country metadata with FATF risk classifications
COUNTRIES_DATA = [
    {"code": "USA", "name": "United States", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 10.0},
    {"code": "IND", "name": "India", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 15.0},
    {"code": "GBR", "name": "United Kingdom", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 10.0},
    {"code": "CAN", "name": "Canada", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 10.0},
    {"code": "DEU", "name": "Germany", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 10.0},
    {"code": "FRA", "name": "France", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 10.0},
    {"code": "SGP", "name": "Singapore", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 12.0},
    {"code": "CHE", "name": "Switzerland", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 1, "base_risk_score": 25.0},
    {"code": "CYM", "name": "Cayman Islands", "is_fatf_grey": 0, "is_tax_haven": 1, "is_fatf_black": 0, "base_risk_score": 65.0},
    {"code": "PAN", "name": "Panama", "is_fatf_grey": 1, "is_fatf_black": 0, "is_tax_haven": 1, "base_risk_score": 75.0},
    {"code": "BVI", "name": "British Virgin Islands", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 1, "base_risk_score": 70.0},
    {"code": "UAE", "name": "United Arab Emirates", "is_fatf_grey": 1, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 55.0},
    {"code": "IRN", "name": "Iran", "is_fatf_grey": 0, "is_fatf_black": 1, "is_tax_haven": 0, "base_risk_score": 98.0},
    {"code": "PRK", "name": "North Korea", "is_fatf_grey": 0, "is_fatf_black": 1, "is_tax_haven": 0, "base_risk_score": 99.0},
    {"code": "SYR", "name": "Syria", "is_fatf_grey": 1, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 85.0},
    {"code": "HKG", "name": "Hong Kong", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 20.0},
    {"code": "AUS", "name": "Australia", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 10.0},
    {"code": "JPN", "name": "Japan", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 10.0},
    {"code": "MEX", "name": "Mexico", "is_fatf_grey": 0, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 40.0},
    {"code": "NGA", "name": "Nigeria", "is_fatf_grey": 1, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 60.0},
    {"code": "TUR", "name": "Turkey", "is_fatf_grey": 1, "is_fatf_black": 0, "is_tax_haven": 0, "base_risk_score": 50.0},
]

FIRST_NAMES = ["James", "Emma", "Liam", "Olivia", "Noah", "Sophia", "Alexander", "Isabella", "William", "Mia",
               "Lucas", "Charlotte", "Henry", "Amelia", "Daniel", "Harper", "Michael", "Evelyn", "Matthew", "Abigail",
               "Carlos", "Sofia", "Mateo", "Valentina", "David", "Fatima", "Tariq", "Chen", "Wei", "Yuki", "Kenji",
               "Elena", "Dmitri", "Chloe", "Arthur", "Gabriel", "Camila", "Viktor", "Aaliyah", "Zayn",
               "Rajesh", "Pooja", "Amit", "Sunita", "Arjun", "Deepak", "Sneha", "Rohan", "Ananya", "Rahul", "Vikram"]

LAST_NAMES = ["Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez",
              "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin",
              "Al-Mansoor", "Zhao", "Tanaka", "Ivanov", "Dubois", "Santos", "Novak", "O'Connor",
              "Verma", "Patel", "Iyer", "Gupta", "Reddy", "Sharma", "Kumar", "Singh", "Banerjee", "Mehta"]

COMPANIES = [
    "Apex Trading Global LLC", "Blue Horizon Logistics Ltd", "Vanguard Capital Partners", "Sterling Trust Corp",
    "Nexus Digital Holdings", "Pacific Rim Minerals Inc", "Evergreen Commodity Traders", "Silverline Shipping AG",
    "Starlight Ventures LLC", "Zenith Offshore Services", "Alpha Oceanic Consulting", "Prime Meridian Capital",
    "Golden Crest Holdings", "Global Freight & Cargo Ltd", "Crown Jewelers & Bullion Inc", "Atlas Commodities FZE",
    "Bharat Logistics Ltd", "Deccan Commodity Trading", "Hindustan Agro Exports", "Tata-Birla Tech Ventures", "Mumbai Gold Bullion Corp"
]

RULES_DATA = [
    {
        "rule_code": "RULE_LARGE_AMOUNT",
        "name": "Mandatory Large Cash / Wire Reporting Threshold",
        "description": "Flags transactions exceeding the $10,000 regulatory reporting threshold (CTR/SAR mandate).",
        "category": "Threshold",
        "severity": AlertSeverity.HIGH,
        "weight": 25.0,
        "parameters": {"threshold": 10000.0, "critical_threshold": 50000.0}
    },
    {
        "rule_code": "RULE_STRUCTURING",
        "name": "Structuring & Smurfing Detection",
        "description": "Flags multiple sequential sub-threshold transactions ($8,000-$9,999) designed to evade reporting limits.",
        "category": "Structuring",
        "severity": AlertSeverity.CRITICAL,
        "weight": 40.0,
        "parameters": {"lower_limit": 8000.0, "upper_limit": 9999.0, "window_hours": 48, "count": 2}
    },
    {
        "rule_code": "RULE_RAPID_VELOCITY",
        "name": "High-Velocity Rapid Burst Transfers",
        "description": "Flags abnormal frequency spikes of 4+ consecutive transactions within 15 minutes.",
        "category": "Velocity",
        "severity": AlertSeverity.HIGH,
        "weight": 30.0,
        "parameters": {"burst_count": 4, "window_minutes": 15}
    },
    {
        "rule_code": "RULE_HIGH_RISK_GEO",
        "name": "FATF Sanctioned / Offshore Secrecy Corridor",
        "description": "Flags cross-border funds movement involving FATF blacklisted jurisdictions or tax havens.",
        "category": "Geography",
        "severity": AlertSeverity.CRITICAL,
        "weight": 35.0,
        "parameters": {"check_black_list": True, "check_grey_list": True, "check_tax_haven": True}
    },
    {
        "rule_code": "RULE_VOLUME_SPIKE",
        "name": "Sudden Deviation from Historical Customer Baseline",
        "description": "Flags transactions exceeding 3.5x the customer's established 30-day average transaction baseline.",
        "category": "Behavioral",
        "severity": AlertSeverity.MEDIUM,
        "weight": 20.0,
        "parameters": {"multiplier": 3.5, "min_amount": 5000.0}
    },
    {
        "rule_code": "RULE_DORMANT_ACTIVATION",
        "name": "Sudden Reactivation of Dormant Account",
        "description": "Flags high-value fund flows through dormant or newly reactivated shell accounts.",
        "category": "Behavioral",
        "severity": AlertSeverity.HIGH,
        "weight": 25.0,
        "parameters": {"min_amount": 3000.0}
    },
    {
        "rule_code": "RULE_CRYPTO_HIGH_VALUE",
        "name": "High-Value Digital Asset / Crypto Off-Ramp",
        "description": "Flags large un-hosted crypto exchange withdrawals and digital currency asset purchases.",
        "category": "Product",
        "severity": AlertSeverity.HIGH,
        "weight": 22.0,
        "parameters": {"min_amount": 7000.0}
    }
]

def seed_database(db: Session, customer_count: int = 1050, account_count: int = 1600, transaction_count: int = 20500):
    print("=== Starting AML Database Seeding ===")
    Base.metadata.create_all(bind=engine)

    # 1. Seed Countries
    print("1. Seeding Jurisdictions & FATF Risk Matrix...")
    for c_data in COUNTRIES_DATA:
        existing = db.query(Country).filter(Country.code == c_data["code"]).first()
        if not existing:
            c = Country(**c_data)
            db.add(c)
    db.commit()

    # 2. Seed Default Users with All Roles
    print("2. Seeding System Compliance Users & RBAC...")
    default_users = [
        {"email": "admin@aml-shield.com", "username": "admin", "full_name": "Chief Compliance Officer (Admin)", "role": UserRole.ADMIN, "department": "Executive Compliance"},
        {"email": "analyst@aml-shield.com", "username": "analyst", "full_name": "Senior AML Analyst", "role": UserRole.AML_ANALYST, "department": "Transaction Monitoring Unit"},
        {"email": "investigator@aml-shield.com", "username": "investigator", "full_name": "Lead Financial Crime Investigator", "role": UserRole.INVESTIGATOR, "department": "Special Investigations Unit"},
        {"email": "viewer@aml-shield.com", "username": "viewer", "full_name": "Auditor & Regulatory Viewer", "role": UserRole.VIEWER, "department": "Internal Audit"},
    ]
    
    hashed_pwd = get_password_hash("Password123!")
    seeded_users = []
    for u_info in default_users:
        user = db.query(User).filter(User.username == u_info["username"]).first()
        if not user:
            user = User(
                email=u_info["email"],
                username=u_info["username"],
                hashed_password=hashed_pwd,
                full_name=u_info["full_name"],
                role=u_info["role"],
                department=u_info["department"],
                is_active=True
            )
            db.add(user)
            db.commit()
            db.refresh(user)
        seeded_users.append(user)

    admin_user = seeded_users[0]
    analyst_user = seeded_users[1]
    investigator_user = seeded_users[2]

    # 3. Seed Alert Rules
    print("3. Seeding AML Configurable Rules...")
    for r_data in RULES_DATA:
        rule = db.query(AlertRule).filter(AlertRule.rule_code == r_data["rule_code"]).first()
        if not rule:
            rule = AlertRule(**r_data)
            db.add(rule)
    db.commit()

    # 4. Seed ML Model Registry Entry
    print("4. Registering AML ML Models in Registry...")
    existing_model = db.query(MLModelRegistry).filter(MLModelRegistry.version == "v1.4").first()
    if not existing_model:
        ml_entry = MLModelRegistry(
            model_name="IsolationForest-AML-Supervised-v1.4",
            model_type="IsolationForest + Ensemble",
            version="v1.4",
            status="Active",
            precision=0.928,
            recall=0.894,
            f1_score=0.911,
            auc_roc=0.952,
            false_positive_rate=0.072,
            training_samples_count=20000,
            hyperparameters={"n_estimators": 100, "contamination": 0.06, "max_features": 11},
            feature_names=[
                "log_amount", "amount_to_baseline_ratio", "z_score_amount", "turnover_utilization",
                "is_high_risk_sender_country", "is_high_risk_receiver_country", "is_crypto_tx",
                "is_cash_tx", "is_dormant_account", "sender_historical_suspicious_count", "balance_to_amount_ratio"
            ]
        )
        db.add(ml_entry)
        db.commit()

    # Check if customers already seeded
    current_cust_count = db.query(Customer).count()
    if current_cust_count >= 1000:
        print(f"Database already populated with {current_cust_count} customers. Skipping bulk customer creation.")
        return

    # 5. Generate Synthetic Customers & Accounts
    print(f"5. Generating {customer_count} realistic customers and {account_count} accounts...")
    countries = [c["code"] for c in COUNTRIES_DATA]
    country_weights = [35, 20, 10, 8, 7, 5, 3, 2, 1, 1, 1, 2, 0.5, 0.5, 0.5, 1.0, 1.0, 1.0, 1.5, 1.0, 1.0]

    customers: List[Customer] = []
    accounts: List[Account] = []

    for i in range(1, customer_count + 1):
        c_type = CustomerType.CORPORATE if (i % 6 == 0) else CustomerType.INDIVIDUAL
        c_code = random.choices(countries, weights=country_weights)[0]
        is_india = (c_code == "IND")
        curr = "INR" if is_india else "USD"

        if c_type == CustomerType.CORPORATE:
            name = random.choice(COMPANIES) + f" #{i%50 + 1}"
            expected_turnover = random.uniform(4000000.0, 45000000.0) if is_india else random.uniform(50000.0, 500000.0)
            avg_tx = random.uniform(500000.0, 3500000.0) if is_india else random.uniform(8000.0, 45000.0)
        else:
            name = f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"
            expected_turnover = random.uniform(250000.0, 2000000.0) if is_india else random.uniform(3000.0, 25000.0)
            avg_tx = random.uniform(15000.0, 180000.0) if is_india else random.uniform(250.0, 2500.0)
        
        # Inject ~5% high-risk suspicious customer base
        is_suspicious_cust = (i % 22 == 0)
        risk_score = round(random.uniform(75.0, 96.0), 1) if is_suspicious_cust else round(random.uniform(5.0, 32.0), 1)
        risk_level = RiskLevel.CRITICAL if risk_score >= 75 else (RiskLevel.HIGH if risk_score >= 50 else (RiskLevel.MEDIUM if risk_score >= 25 else RiskLevel.LOW))

        kyc_status = KYCStatus.ENHANCED_DUE_DILIGENCE if is_suspicious_cust else KYCStatus.VERIFIED

        cust = Customer(
            customer_id=f"CUST-{10000 + i}",
            name=name,
            customer_type=c_type,
            email=f"user_{i}@domain-fintech.com",
            phone=f"+91-{random.randint(700,999)}-{random.randint(100,999)}-{random.randint(1000,9999)}" if is_india else f"+1-{random.randint(200,999)}-{random.randint(100,999)}-{random.randint(1000,9999)}",
            country_code=c_code,
            kyc_status=kyc_status,
            occupation_industry="Wholesale Trade" if c_type == CustomerType.CORPORATE else "Professional Services",
            expected_monthly_turnover=expected_turnover,
            avg_transaction_amount=avg_tx,
            total_volume=0.0,
            transaction_count=0,
            suspicious_transaction_count=random.randint(3, 12) if is_suspicious_cust else 0,
            risk_score=risk_score,
            risk_level=risk_level,
            behavioral_profile={
                "normal_range_min": round(avg_tx * 0.3, 2),
                "normal_range_max": round(avg_tx * 2.2, 2),
                "typical_frequency": "Daily" if c_type == CustomerType.CORPORATE else "Weekly",
                "dominant_currency": curr
            },
            created_at=datetime.utcnow() - timedelta(days=random.randint(90, 720))
        )
        db.add(cust)
        customers.append(cust)

    db.commit()
    print(f"Created {len(customers)} customers.")

    # Create Accounts
    acc_idx = 1
    for cust in customers:
        num_accounts = random.choices([1, 2, 3], weights=[70, 25, 5])[0]
        is_india = (cust.country_code == "IND")
        curr = "INR" if is_india else "USD"
        for a in range(num_accounts):
            acc_balance = (
                random.uniform(400000.0, 20000000.0) if cust.customer_type == CustomerType.CORPORATE else random.uniform(40000.0, 2500000.0)
            ) if is_india else (
                random.uniform(5000.0, 250000.0) if cust.customer_type == CustomerType.CORPORATE else random.uniform(500.0, 35000.0)
            )
            acc = Account(
                account_number=f"ACC-{100000 + acc_idx}",
                customer_id=cust.id,
                account_type="Business Checking" if cust.customer_type == CustomerType.CORPORATE else random.choice(["Checking", "Savings"]),
                currency=curr,
                balance=round(acc_balance, 2),
                status="Dormant" if (acc_idx % 45 == 0) else "Active",
                is_shell_suspect=1 if (cust.risk_score >= 75 and acc_idx % 3 == 0) else 0,
                created_at=cust.created_at + timedelta(days=1)
            )
            db.add(acc)
            accounts.append(acc)
            acc_idx += 1

    db.commit()
    print(f"Created {len(accounts)} accounts.")

    # 6. Generate 20,000+ Synthetic Transactions with Rich Labeled Laundering Typologies
    print(f"6. Generating {transaction_count} synthetic transactions including known AML topologies...")
    
    # Pre-select laundering ring accounts for deterministic topology patterns
    ring_circular = accounts[0:min(5, len(accounts))] # Circular ring: A -> B -> C -> D -> A
    ring_structuring = accounts[min(5, len(accounts)-3):min(8, len(accounts))] # Smurfing multiple $9,200-$9,800
    ring_fan_in = accounts[min(9, len(accounts)-1)] # Receiver of fan in
    fan_in_sources = accounts[min(10, len(accounts)-6):min(16, len(accounts))] # sources sending to one
    ring_fan_out = accounts[min(17, len(accounts)-1)] # One dispersing to many
    fan_out_targets = accounts[min(18, len(accounts)-6):min(24, len(accounts))] # recipients
    ring_layering = accounts[min(25, len(accounts)-4):min(29, len(accounts))] # Layering chain: A -> B -> C -> D

    transactions_batch: List[Transaction] = []
    base_time = datetime.utcnow() - timedelta(days=45)

    tx_types = [
        TransactionType.WIRE_TRANSFER, TransactionType.ACH, TransactionType.INTERNATIONAL_TRANSFER,
        TransactionType.CASH_DEPOSIT, TransactionType.INTERNAL_TRANSFER, TransactionType.CRYPTO_PURCHASE
    ]
    tx_type_weights = [35, 30, 15, 10, 7, 3]

    # A. Inject Circular Laundering Transactions (A -> B -> C -> D -> A)
    print("  Injecting Circular Laundering Ring transactions...")
    circ_loops = min(12, max(2, transaction_count // 100))
    for loop in range(circ_loops):
        loop_time = base_time + timedelta(days=loop * 3, hours=random.randint(1, 10))
        amt = round(random.uniform(42000.0, 78000.0), 2)
        for step in range(len(ring_circular)):
            s_acc = ring_circular[step]
            r_acc = ring_circular[(step + 1) % len(ring_circular)]
            tx_obj = Transaction(
                transaction_id=f"TX-RING-CIRC-{loop}-{step}",
                timestamp=loop_time + timedelta(minutes=step * 25),
                amount=amt - (step * 350.0), # slight fee deduction per hop
                currency="USD",
                sender_account_id=s_acc.id,
                receiver_account_id=r_acc.id,
                sender_name=s_acc.customer.name,
                receiver_name=r_acc.customer.name,
                sender_country=s_acc.customer.country_code,
                receiver_country=r_acc.customer.country_code,
                transaction_type=TransactionType.WIRE_TRANSFER,
                status=TransactionStatus.FLAGGED,
                risk_score=94.5,
                risk_level=RiskLevel.CRITICAL,
                rule_score=85.0,
                ml_score=92.0,
                customer_score=88.0,
                network_score=96.0,
                geo_score=80.0,
                pattern_detected="Circular Transaction Loop",
                rule_violations=[{"rule_name": "Circular Transaction Pattern", "severity": "Critical", "score_impact": 40.0}],
                risk_indicators=[
                    {"indicator": "Circular Transaction Loop", "severity": "Critical", "description": "Part of circular laundering loop A -> B -> C -> D -> A.", "confidence_score": 0.98, "contribution": 40.0},
                    {"indicator": "High Velocity Movement", "severity": "High", "description": "Rapid multi-hop routing of funds across multiple entities in < 2 hours.", "confidence_score": 0.94, "contribution": 30.0}
                ]
            )
            transactions_batch.append(tx_obj)

    # B. Inject Structuring / Smurfing Transactions ($8,500 - $9,950)
    print("  Injecting Structuring / Smurfing transactions...")
    smurf_groups = min(15, max(2, transaction_count // 80))
    for s_group in range(smurf_groups):
        s_time = base_time + timedelta(days=s_group * 2, hours=random.randint(8, 16))
        s_sender = ring_structuring[s_group % len(ring_structuring)]
        s_recv = accounts[(s_group + 15) % len(accounts)]
        for tx_idx in range(4): # 4 sub-threshold transfers in 24 hours
            smurf_amt = round(random.uniform(8800.0, 9950.0), 2)
            tx_obj = Transaction(
                transaction_id=f"TX-SMURF-{s_group}-{tx_idx}",
                timestamp=s_time + timedelta(hours=tx_idx * 4),
                amount=smurf_amt,
                currency="USD",
                sender_account_id=s_sender.id,
                receiver_account_id=s_recv.id,
                sender_name=s_sender.customer.name,
                receiver_name=s_recv.customer.name,
                sender_country=s_sender.customer.country_code,
                receiver_country=s_recv.customer.country_code,
                transaction_type=TransactionType.CASH_DEPOSIT if tx_idx % 2 == 0 else TransactionType.WIRE_TRANSFER,
                status=TransactionStatus.FLAGGED,
                risk_score=89.0,
                risk_level=RiskLevel.CRITICAL,
                rule_score=80.0,
                ml_score=88.0,
                customer_score=75.0,
                network_score=85.0,
                geo_score=30.0,
                pattern_detected="Structuring / Smurfing Pattern",
                rule_violations=[{"rule_name": "Structuring / Smurfing Detection", "severity": "Critical", "score_impact": 40.0}],
                risk_indicators=[
                    {"indicator": "Suspected Structuring / Smurfing Pattern", "severity": "Critical", "description": f"Repeated sub-threshold transfer of ${smurf_amt:,.2f} to evade $10,000 CTR reporting mandate.", "confidence_score": 0.96, "contribution": 40.0}
                ]
            )
            transactions_batch.append(tx_obj)

    # C. Inject Fan-In (Aggregation) & Fan-Out (Dispersion)
    print("  Injecting Fan-In & Fan-Out topology transactions...")
    fan_in_time = base_time + timedelta(days=20)
    for src in fan_in_sources:
        tx_obj = Transaction(
            transaction_id=f"TX-FANIN-{src.id}",
            timestamp=fan_in_time + timedelta(minutes=random.randint(10, 180)),
            amount=round(random.uniform(15000.0, 35000.0), 2),
            currency="USD",
            sender_account_id=src.id,
            receiver_account_id=ring_fan_in.id,
            sender_name=src.customer.name,
            receiver_name=ring_fan_in.customer.name,
            sender_country=src.customer.country_code,
            receiver_country=ring_fan_in.customer.country_code,
            transaction_type=TransactionType.WIRE_TRANSFER,
            status=TransactionStatus.FLAGGED,
            risk_score=86.0,
            risk_level=RiskLevel.CRITICAL,
            rule_score=70.0,
            ml_score=82.0,
            customer_score=80.0,
            network_score=92.0,
            geo_score=40.0,
            pattern_detected="Fan-In (Fund Aggregation)",
            risk_indicators=[
                {"indicator": "Fan-In Aggregation Pattern", "severity": "High", "description": "Multiple independent entities funneling substantial funds into single target collector account.", "confidence_score": 0.92, "contribution": 35.0}
            ]
        )
        transactions_batch.append(tx_obj)

    # D. Inject Layering Chain (A -> B -> C -> D)
    print("  Injecting Layering Chain transactions...")
    layering_time = base_time + timedelta(days=28)
    for i in range(len(ring_layering) - 1):
        s_acc = ring_layering[i]
        r_acc = ring_layering[i + 1]
        tx_obj = Transaction(
            transaction_id=f"TX-LAYERING-{i}",
            timestamp=layering_time + timedelta(hours=i * 2),
            amount=round(random.uniform(55000.0, 60000.0) - (i * 800), 2),
            currency="USD",
            sender_account_id=s_acc.id,
            receiver_account_id=r_acc.id,
            sender_name=s_acc.customer.name,
            receiver_name=r_acc.customer.name,
            sender_country=s_acc.customer.country_code,
            receiver_country=r_acc.customer.country_code,
            transaction_type=TransactionType.INTERNATIONAL_TRANSFER,
            status=TransactionStatus.FLAGGED,
            risk_score=88.5,
            risk_level=RiskLevel.CRITICAL,
            rule_score=75.0,
            ml_score=85.0,
            customer_score=80.0,
            network_score=90.0,
            geo_score=75.0,
            pattern_detected="Layering Chain",
            risk_indicators=[
                {"indicator": "Multi-Hop Layering Chain", "severity": "Critical", "description": "Rapid sequential pass-through of funds across international shell intermediaries.", "confidence_score": 0.95, "contribution": 35.0}
            ]
        )
        transactions_batch.append(tx_obj)

    # E. Generate Remaining Standard & Normal Retail / Commercial Transactions
    print(f"  Generating bulk retail & commercial traffic (up to {transaction_count} total)...")
    remaining_count = transaction_count - len(transactions_batch)

    for i in range(1, remaining_count + 1):
        # Pick sender & receiver accounts
        s_acc = random.choice(accounts)
        r_acc = random.choice(accounts)
        while r_acc.id == s_acc.id:
            r_acc = random.choice(accounts)

        tx_t = random.choices(tx_types, weights=tx_type_weights)[0]
        
        # Determine amount
        if s_acc.customer.customer_type == CustomerType.CORPORATE:
            amt = round(random.lognormvariate(8.8, 1.1), 2)
        else:
            amt = round(random.lognormvariate(5.8, 1.2), 2)
        
        amt = max(5.0, min(amt, 250000.0))

        # Time progression
        days_offset = random.uniform(0, 45)
        tx_ts = base_time + timedelta(days=days_offset, minutes=random.randint(0, 1440))

        # Normal risk scoring baseline
        is_high_risk_sender = s_acc.customer.country.is_fatf_black or s_acc.customer.country.is_tax_haven if s_acc.customer.country else False
        is_large = amt >= 10000.0

        if is_high_risk_sender and is_large:
            r_score = round(random.uniform(70.0, 92.0), 1)
            r_level = RiskLevel.CRITICAL if r_score >= 75 else RiskLevel.HIGH
            tx_status = TransactionStatus.FLAGGED
        elif is_large:
            r_score = round(random.uniform(45.0, 68.0), 1)
            r_level = RiskLevel.HIGH if r_score >= 50 else RiskLevel.MEDIUM
            tx_status = TransactionStatus.UNDER_REVIEW
        elif random.random() < 0.03: # occasional false alarm / anomaly
            r_score = round(random.uniform(35.0, 58.0), 1)
            r_level = RiskLevel.MEDIUM
            tx_status = TransactionStatus.COMPLETED
        else:
            r_score = round(random.uniform(2.0, 22.0), 1)
            r_level = RiskLevel.LOW
            tx_status = TransactionStatus.COMPLETED

        tx_currency = "INR" if (s_acc.currency == "INR" or r_acc.currency == "INR") else "USD"
        tx_amount = round(amt * 85.0, 2) if tx_currency == "INR" else amt
        symbol = "₹" if tx_currency == "INR" else "$"

        tx_obj = Transaction(
            transaction_id=f"TX-{1000000 + i}",
            timestamp=tx_ts,
            amount=tx_amount,
            currency=tx_currency,
            sender_account_id=s_acc.id,
            receiver_account_id=r_acc.id,
            sender_name=s_acc.customer.name,
            receiver_name=r_acc.customer.name,
            sender_country=s_acc.customer.country_code,
            receiver_country=r_acc.customer.country_code,
            transaction_type=tx_t,
            status=tx_status,
            risk_score=r_score,
            risk_level=r_level,
            rule_score=round(r_score * 0.9, 1),
            ml_score=round(r_score * 1.05, 1),
            customer_score=float(s_acc.customer.risk_score),
            network_score=15.0 if r_score < 50 else 70.0,
            geo_score=75.0 if is_high_risk_sender else 10.0,
            pattern_detected=None if r_score < 50 else "Statistical Volume Anomaly",
            risk_indicators=[
                {"indicator": "Normal Transaction Profile" if r_score < 50 else "High-Value Transfer",
                 "severity": r_level.value,
                 "description": "Consistent with standard banking activity." if r_score < 50 else f"Transaction amount ({symbol}{tx_amount:,.2f} {tx_currency}) flagged for compliance review.",
                 "confidence_score": 0.95, "contribution": 10.0}
            ]
        )
        transactions_batch.append(tx_obj)

        if len(transactions_batch) >= 2000:
            db.bulk_save_objects(transactions_batch)
            db.commit()
            print(f"  Committed batch... total saved so far: {i}")
            transactions_batch = []

    if transactions_batch:
        db.bulk_save_objects(transactions_batch)
        db.commit()

    print(f"7. Successfully saved all {transaction_count} transactions.")

    # Update Customer aggregate statistics
    print("8. Calculating aggregate customer volume metrics...")
    for cust in customers[:200]:
        tx_count = db.query(Transaction).join(Account, Transaction.sender_account_id == Account.id).filter(Account.customer_id == cust.id).count()
        cust.transaction_count = tx_count
    db.commit()

    # 9. Create Alerts & Analyst Feedback Entries (Demonstrating False-Positive Reduction)
    print("9. Generating Alert Queue & Analyst Feedback loop records...")
    flagged_txs = db.query(Transaction).filter(Transaction.risk_score >= 50.0).limit(80).all()
    
    alerts_created: List[Alert] = []
    for idx, f_tx in enumerate(flagged_txs):
        alt_status = AlertStatus.NEW
        if idx % 4 == 0:
            alt_status = AlertStatus.INVESTIGATING
        elif idx % 4 == 1:
            alt_status = AlertStatus.RESOLVED
        elif idx % 4 == 2:
            alt_status = AlertStatus.FALSE_POSITIVE

        alert = Alert(
            alert_id=f"ALT-{1000 + idx}",
            transaction_id=f_tx.id,
            customer_id=f_tx.sender_account.customer_id,
            alert_type=f_tx.pattern_detected or "High-Risk Transaction Flow",
            description=f"Transaction {f_tx.transaction_id} of ${f_tx.amount:,.2f} flagged with risk score {f_tx.risk_score}.",
            severity=AlertSeverity.CRITICAL if f_tx.risk_score >= 75 else AlertSeverity.HIGH,
            risk_score=f_tx.risk_score,
            status=alt_status,
            assigned_to_id=analyst_user.id if idx % 2 == 0 else investigator_user.id,
            evidence_summary={
                "transaction_id": f_tx.transaction_id,
                "amount": f_tx.amount,
                "sender": f_tx.sender_name,
                "receiver": f_tx.receiver_name,
                "pattern": f_tx.pattern_detected
            },
            created_at=f_tx.timestamp + timedelta(minutes=5)
        )
        db.add(alert)
        alerts_created.append(alert)
    db.commit()

    # Analyst Feedback entries
    for idx, alt in enumerate(alerts_created[:40]):
        if alt.status == AlertStatus.FALSE_POSITIVE:
            disposition = FeedbackDisposition.FALSE_POSITIVE
            reason = "Legitimate business inventory purchase with documented invoice."
        elif alt.risk_score >= 85.0:
            disposition = FeedbackDisposition.CONFIRMED_SUSPICIOUS
            reason = "Corroborated structuring ring; submitted for SAR filing."
        elif idx % 2 == 0:
            disposition = FeedbackDisposition.TRUE_POSITIVE
            reason = "Pattern verified against offshore pass-through account."
        else:
            disposition = FeedbackDisposition.NEEDS_INVESTIGATION
            reason = "Pending beneficial ownership clarification from counterparty bank."

        fb = AnalystFeedback(
            alert_id=alt.id,
            analyst_id=analyst_user.id,
            disposition=disposition,
            comments=reason,
            override_reason="Model Threshold Tuning" if disposition == FeedbackDisposition.FALSE_POSITIVE else None,
            created_at=alt.created_at + timedelta(hours=2)
        )
        db.add(fb)
    db.commit()

    # 10. Create Investigation Cases
    print("10. Seeding Active Investigation Cases Dossiers & Notes...")
    high_risk_alerts = [a for a in alerts_created if a.risk_score >= 80.0][:10]
    for c_idx, h_alert in enumerate(high_risk_alerts):
        case = InvestigationCase(
            case_id=f"CASE-2026-{100 + c_idx}",
            title=f"Investigation into {h_alert.customer.name} — {h_alert.alert_type}",
            summary=f"Special investigation initiated following automated alert {h_alert.alert_id}. Suspected multi-hop funds movement totaling significant volume.",
            customer_id=h_alert.customer_id,
            alert_id=h_alert.id,
            assigned_to_id=investigator_user.id,
            status=CaseStatus.UNDER_INVESTIGATION if c_idx % 2 == 0 else CaseStatus.CONFIRMED_SUSPICIOUS,
            risk_level=RiskLevel.CRITICAL if h_alert.risk_score >= 85 else RiskLevel.HIGH,
            total_suspicious_amount=h_alert.transaction.amount if h_alert.transaction else 150000.0,
            transaction_count=random.randint(4, 18),
            sar_filing_status="Draft" if c_idx % 2 == 0 else "Ready",
            sar_reference_number=f"SAR-FINCEN-2026-{9000 + c_idx}",
            evidence_payload={
                "alert_id": h_alert.alert_id,
                "primary_suspect": h_alert.customer.name,
                "pattern": h_alert.alert_type,
                "key_corridors": ["USA", "PAN", "CYM"]
            }
        )
        db.add(case)
        db.commit()
        db.refresh(case)

        # Add investigator notes
        note1 = CaseNote(
            case_id=case.id,
            author_id=investigator_user.id,
            note=f"Initiated deep trace on account network. Identified {case.transaction_count} connected high-velocity transactions.",
            note_type="Evidence",
            created_at=datetime.utcnow() - timedelta(days=2)
        )
        note2 = CaseNote(
            case_id=case.id,
            author_id=analyst_user.id,
            note="Cross-referenced corporate entity registry; beneficial owner listed in offshore registry.",
            note_type="General Note",
            created_at=datetime.utcnow() - timedelta(days=1)
        )
        db.add(note1)
        db.add(note2)
    db.commit()

    # 11. Seed In-App Notifications
    print("11. Seeding Real-Time In-App Notifications...")
    from app.models.notification import Notification, NotificationType
    demo_notifs = [
        Notification(
            title="Critical Structuring Alert Triggered",
            message="Alert ALT-1002 generated for Rajesh Kumar Verma (Risk: 94/100). Immediate triage required.",
            notification_type=NotificationType.ALERT,
            link="/alerts/1",
            is_read=False,
            created_at=datetime.utcnow() - timedelta(minutes=15)
        ),
        Notification(
            title="Investigation Case Escalated",
            message="CASE-2026-101 assigned to Lead Investigator. Potential FATF corridor layering detected.",
            notification_type=NotificationType.CASE,
            link="/investigations/1",
            is_read=False,
            created_at=datetime.utcnow() - timedelta(hours=1)
        ),
        Notification(
            title="System Surveillance Health Optimal",
            message="AML Detection Pipeline processed 20,500 transactions with sub-10ms query latency.",
            notification_type=NotificationType.SYSTEM,
            link="/dashboard",
            is_read=True,
            created_at=datetime.utcnow() - timedelta(hours=3)
        ),
        Notification(
            title="Sanctions Watchlist Match",
            message="Customer CUST-10045 matched OFAC / FIU-IND enhanced due diligence watchlist.",
            notification_type=NotificationType.SECURITY,
            link="/customers/1",
            is_read=False,
            created_at=datetime.utcnow() - timedelta(hours=5)
        )
    ]
    for n in demo_notifs:
        db.add(n)
    db.commit()

    print("=== AML Database Seeding Completed Successfully! ===")

if __name__ == "__main__":
    from app.database import SessionLocal
    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
