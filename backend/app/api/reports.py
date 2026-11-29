from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy.orm import Session

from app.database import get_db
from app.core.permissions import get_current_user
from app.models.user import User
from app.services.reporting import ReportingService
from app.schemas.report import ReportGenerateRequest, ReportResponse

router = APIRouter(prefix="/reports", tags=["Reports"])

@router.post("/generate", response_model=ReportResponse)
def generate_report(
    request: ReportGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report_data = ReportingService.generate_report_data(
        db=db,
        report_type=request.report_type,
        start_date=request.start_date,
        end_date=request.end_date,
        customer_id=request.customer_id
    )

    return ReportResponse(
        report_id=report_data["report_id"],
        report_type=report_data["report_type"],
        generated_at=report_data["generated_at"],
        format=request.format or "JSON",
        title=report_data["title"],
        summary_stats=report_data["summary_stats"],
        data=report_data["data"]
    )

@router.get("/export/csv")
def export_report_csv(
    report_type: str = Query("DAILY_AML"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report_data = ReportingService.generate_report_data(db=db, report_type=report_type)
    csv_str = ReportingService.export_csv(report_data)
    
    filename = f"aml_report_{report_type.lower()}_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
    return Response(
        content=csv_str,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/export/pdf")
def export_report_pdf(
    report_type: str = Query("DAILY_AML"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report_data = ReportingService.generate_report_data(db=db, report_type=report_type)
    pdf_bytes = ReportingService.export_pdf_bytes(report_data)
    
    filename = f"aml_report_{report_type.lower()}_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
