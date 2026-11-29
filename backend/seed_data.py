import sys
import os

# Add backend directory to sys.path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine, Base
from app.services.seeder import seed_database

def main():
    print("Resetting and Initializing Database tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, customer_count=1050, account_count=1600, transaction_count=20500)
    finally:
        db.close()

if __name__ == "__main__":
    main()
