import os
import sys

# Ensure backend directory is in Python path for absolute imports
backend_dir = os.path.join(os.path.dirname(__file__), "..", "backend")
sys.path.insert(0, os.path.abspath(backend_dir))

from app.main import app

# Vercel Serverless Function entrypoint
app = app
