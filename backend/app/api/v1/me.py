from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.v1.deps import get_client_ip, get_linked_employee, require_any_role
from app.db.session import get_db
from app.models.attendance import Attendance
from app.models.employee import Employee
from app.models.leave import Leave
from app.models.user import User
from app.schemas.attendance import EmployeeMonthlyCalendarResponse
from app.schemas.common import APIResponse, PaginatedResponse
from app.schemas.holiday import HolidayResponse
from app.schemas.leave import LeaveCreate, LeaveResponse
from app.schemas.user import UserResponse, serialize_user_response
from app.services.attendance_service import AttendanceService
from app.services.holiday_service import HolidayService
from app.services.leave_service import LeaveService

router = APIRouter(prefix="/me", tags=["Self Service (Current User)"])


class MeLeaveCreate(BaseModel):
    """Self-service leave submission. Employee is always derived from the authenticated user."""
    leave_type: str = Field(..., description="CASUAL, SICK, EMERGENCY, ANNUAL, OTHER")
    start_date: date
    end_date: date
    number_of_days: float = Field(..., gt=0)
    reason: str = Field(..., min_length=3)


def _require_linked_employee(db: Session, user: User) -> Employee:
    emp = get_linked_employee(db, user)
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No employee record is linked to your account. Please ask an Administrator to link one.",
        )
    return emp


def _serialize_leave(l: Leave) -> LeaveResponse:
    return LeaveResponse(
        id=l.id,
        employee_id=l.employee_id,
        leave_type=l.leave_type,
        start_date=l.start_date,
        end_date=l.end_date,
        number_of_days=l.number_of_days,
        reason=l.reason,
        status=l.status,
        approved_by=l.approved_by,
        approved_at=l.approved_at,
        rejection_reason=l.rejection_reason,
        employee={
            "id": l.employee.id,
            "employee_id": l.employee.employee_id,
            "full_name": l.employee.full_name,
            "email": l.employee.email,
            "department_name": l.employee.department.name if l.employee.department else None,
            "designation": l.employee.designation,
            "status": l.employee.status,
        } if l.employee else None,
        approver_name=l.approver.full_name if l.approver else None,
        created_at=l.created_at,
        updated_at=l.updated_at,
    )


@router.get("/profile", response_model=APIResponse[dict])
def get_my_profile(
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db),
):
    emp = get_linked_employee(db, current_user)
    return APIResponse(
        success=True,
        message="Profile retrieved",
        data={
            "user": serialize_user_response(current_user).model_dump(mode="json"),
            "linked": emp is not None,
            "employee": {
                "id": emp.id,
                "employee_id": emp.employee_id,
                "full_name": emp.full_name,
                "email": emp.email,
                "phone": emp.phone,
                "designation": emp.designation,
                "department_name": emp.department.name if emp.department else None,
                "joining_date": emp.joining_date.isoformat() if emp.joining_date else None,
                "status": emp.status,
            } if emp else None,
        },
    )


@router.get("/attendance/calendar", response_model=APIResponse[dict])
def get_my_attendance_calendar(
    year: int = Query(..., ge=2000, le=2100),
    month: int = Query(..., ge=1, le=12),
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db),
):
    emp = get_linked_employee(db, current_user)
    if not emp:
        return APIResponse(
            success=True,
            message="No employee record is linked to your account.",
            data={"linked": False, "calendar": None},
        )
    cal = AttendanceService.get_employee_monthly_calendar(db, emp.id, year, month)
    return APIResponse(
        success=True,
        message=f"Monthly attendance calendar for {month}/{year} retrieved",
        data={"linked": True, "calendar": cal.model_dump(mode="json")},
    )


@router.get("/attendance/records", response_model=APIResponse[dict])
def get_my_attendance_records(
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    limit: int = Query(60, ge=1, le=366),
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db),
):
    emp = get_linked_employee(db, current_user)
    if not emp:
        return APIResponse(
            success=True,
            message="No employee record is linked to your account.",
            data={"linked": False, "records": []},
        )
    q = db.query(Attendance).filter(Attendance.employee_id == emp.id)
    if start_date:
        q = q.filter(Attendance.attendance_date >= start_date)
    if end_date:
        q = q.filter(Attendance.attendance_date <= end_date)
    rows = q.order_by(Attendance.attendance_date.desc()).limit(limit).all()
    return APIResponse(
        success=True,
        message="Attendance records retrieved",
        data={
            "linked": True,
            "records": [
                {
                    "id": r.id,
                    "attendance_date": r.attendance_date.isoformat(),
                    "status": r.status,
                    "check_in_time": r.check_in_time.strftime("%H:%M") if r.check_in_time else None,
                    "check_out_time": r.check_out_time.strftime("%H:%M") if r.check_out_time else None,
                    "total_hours": r.total_hours,
                    "overtime_hours": r.overtime_hours,
                    "late_minutes": r.late_minutes,
                    "early_departure_minutes": r.early_departure_minutes,
                    "remarks": r.remarks,
                }
                for r in rows
            ],
        },
    )


@router.get("/leaves", response_model=APIResponse[dict])
def get_my_leaves(
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    status_filter: Optional[str] = Query(None),
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db),
):
    emp = get_linked_employee(db, current_user)
    if not emp:
        return APIResponse(
            success=True,
            message="No employee record is linked to your account.",
            data={
                "linked": False,
                "items": [],
                "total": 0,
                "page": page,
                "page_size": page_size,
                "total_pages": 1,
            },
        )
    skip = (page - 1) * page_size
    items, total = LeaveService.get_leaves(
        db,
        skip=skip,
        limit=page_size,
        employee_id=emp.id,
        status_filter=status_filter,
    )
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    return APIResponse(
        success=True,
        message="Leave history retrieved",
        data={
            "linked": True,
            "items": [_serialize_leave(l).model_dump(mode="json") for l in items],
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages,
        },
    )


@router.post("/leaves", response_model=APIResponse[LeaveResponse], status_code=status.HTTP_201_CREATED)
def apply_my_leave(
    request: Request,
    payload: MeLeaveCreate,
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db),
):
    emp = _require_linked_employee(db, current_user)
    leave_in = LeaveCreate(
        employee_id=emp.id,
        leave_type=payload.leave_type,
        start_date=payload.start_date,
        end_date=payload.end_date,
        number_of_days=payload.number_of_days,
        reason=payload.reason,
    )
    ip = get_client_ip(request)
    leave = LeaveService.apply_leave(db, leave_in, user=current_user, ip_address=ip)
    return APIResponse(
        success=True,
        message="Leave request submitted successfully",
        data=_serialize_leave(leave),
    )


@router.get("/holidays", response_model=APIResponse[List[HolidayResponse]])
def get_my_holidays(
    year: Optional[int] = Query(None),
    current_user: User = Depends(require_any_role),
    db: Session = Depends(get_db),
):
    holidays = HolidayService.get_holidays(db, year=year, active_only=True)
    return APIResponse(
        success=True,
        message="Holidays retrieved",
        data=[HolidayResponse.model_validate(h) for h in holidays],
    )
