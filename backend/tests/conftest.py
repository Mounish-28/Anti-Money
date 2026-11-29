import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from fastapi.testclient import TestClient
import os
import sys

# Ensure backend path in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.database import Base, get_db
from app.main import app
from app.services.seeder import seed_database
from app.core.security import create_access_token

TEST_DATABASE_URL = "sqlite:///./test_aml.db"

engine_test = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine_test)

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine_test)
    Base.metadata.create_all(bind=engine_test)
    db = TestingSessionLocal()
    try:
        seed_database(db, customer_count=50, account_count=80, transaction_count=300)
    finally:
        db.close()
    yield
    Base.metadata.drop_all(bind=engine_test)
    if os.path.exists("./test_aml.db"):
        try:
            os.remove("./test_aml.db")
        except Exception:
            pass

@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()

@pytest.fixture
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()

@pytest.fixture
def admin_token():
    return create_access_token(subject="admin", role="Admin")

@pytest.fixture
def analyst_token():
    return create_access_token(subject="analyst", role="AML Analyst")
