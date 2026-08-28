from datetime import date
from typing import Optional, List
from pydantic import BaseModel, Field


class ReportFilter(BaseModel):
    start_date: date
    end_date: date
    department_id: Optional[int] = None
    employee_id: Optional[int] = None
    status: Optional[str] = None


class AttendanceReportRow(BaseModel):
    employee_code: str
    employee_name: str
    department_name: str
    designation: Optional[str] = "Staff"
    attendance_date: date
    status: str
    check_in: Optional[str] = "-"
    check_out: Optional[str] = "-"
    total_hours: Optional[float] = 0.0
    overtime_hours: Optional[float] = 0.0
    late_minutes: Optional[int] = 0
    early_departure_minutes: Optional[int] = 0
    remarks: Optional[str] = ""


class EmployeeAttendanceSummaryRow(BaseModel):
    employee_code: str
    employee_name: str
    department_name: str
    total_working_days: int
    present_days: int
    absent_days: int
    leave_days: int
    half_days: int
    week_off_days: int
    holiday_days: int
    wfh_days: int
    total_hours: float
    total_overtime: float
    attendance_percentage: float
