from fastapi import APIRouter
from app.api.auth import router as auth_router
from app.api.dashboard import router as dashboard_router
from app.api.transactions import router as transactions_router
from app.api.customers import router as customers_router
from app.api.alerts import router as alerts_router
from app.api.cases import router as cases_router
from app.api.network import router as network_router
from app.api.detection import router as detection_router
from app.api.reports import router as reports_router
from app.api.admin import router as admin_router
from app.api.notifications import router as notifications_router
from app.api.search import router as search_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(dashboard_router)
api_router.include_router(transactions_router)
api_router.include_router(customers_router)
api_router.include_router(alerts_router)
api_router.include_router(cases_router)
api_router.include_router(network_router)
api_router.include_router(detection_router)
api_router.include_router(reports_router)
api_router.include_router(admin_router)
api_router.include_router(notifications_router)
api_router.include_router(search_router)
