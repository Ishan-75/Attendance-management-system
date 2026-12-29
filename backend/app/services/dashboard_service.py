from datetime import date, timedelta
from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func, or_
from app.models.employee import Employee, EmployeeStatus
from app.models.attendance import Attendance, AttendanceStatus
from app.models.department import Department
from app.models.leave import Leave, LeaveStatus
from app.models.audit_log import AuditLog
from app.schemas.dashboard import (
    DashboardSummary,
    DepartmentAttendanceStat,
    AttendanceTrendPoint,
    RecentActivityItem,
    DashboardData
)
from app.schemas.leave import LeaveResponse
from app.core.attendance_calc import (
    calculate_attendance_percentage,
    count_effective_present_from_statuses,
    get_setting_value as get_canonical_setting,
    is_counted_working_day,
    parse_weekly_off_days,
)
from app.core.timezone import get_current_date
from app.models.holiday import Holiday
import calendar


class DashboardService:
    @staticmethod
    def get_dashboard_data(
        db: Session,
        target_date: Optional[date] = None,
        include_audit_logs: bool = False,
    ) -> DashboardData:
        """Fetch all aggregated metrics, trend points, department stats, and recent activities."""
        today = target_date or get_current_date()

        # 1. Total and Active Employees
        total_employees = db.query(Employee).filter(Employee.deleted_at.is_(None)).count()
        active_employees = db.query(Employee).filter(
            Employee.deleted_at.is_(None),
            Employee.status == EmployeeStatus.ACTIVE,
            or_(Employee.joining_date.is_(None), Employee.joining_date <= today)
        ).count()

        # 2. Today's attendance counts (exclude holidays, week offs, and approved leaves from working pool)
        holiday_dates = {
            h.date for h in db.query(Holiday).filter(
                Holiday.date == today,
                Holiday.is_active.is_(True)
            ).all()
        }
        weekly_offs = parse_weekly_off_days(get_canonical_setting(db, "weekly_off_days", "Saturday,Sunday"))
        is_today_non_working = (today in holiday_dates) or (calendar.day_name[today.weekday()].lower() in weekly_offs)

        records = db.query(Attendance).join(Employee).filter(
            Attendance.attendance_date == today,
            Employee.deleted_at.is_(None),
            Employee.status == EmployeeStatus.ACTIVE,
            or_(Employee.joining_date.is_(None), Employee.joining_date <= today)
        ).all()

        approved_leave_emp_ids = {
            lv.employee_id for lv in db.query(Leave).filter(
                Leave.status == LeaveStatus.APPROVED,
                Leave.start_date <= today,
                Leave.end_date >= today,
            ).all()
        }

        present_count = sum(1 for r in records if r.status == AttendanceStatus.PRESENT)
        absent_count = sum(1 for r in records if r.status == AttendanceStatus.ABSENT)
        leave_count = sum(1 for r in records if r.status == AttendanceStatus.LEAVE)
        week_off_count = sum(1 for r in records if r.status == AttendanceStatus.WEEK_OFF)
        half_day_count = sum(1 for r in records if r.status == AttendanceStatus.HALF_DAY)
        holiday_count = sum(1 for r in records if r.status == AttendanceStatus.HOLIDAY)
        wfh_count = sum(1 for r in records if r.status == AttendanceStatus.WORK_FROM_HOME)

        marked_total = len(records)
        unmarked_count = max(0, active_employees - marked_total)

        excluded_emp_ids = {
            r.employee_id for r in records
            if r.status in (AttendanceStatus.WEEK_OFF, AttendanceStatus.HOLIDAY, AttendanceStatus.LEAVE)
        } | approved_leave_emp_ids
        working_pool = 0 if is_today_non_working else max(0, active_employees - len(excluded_emp_ids))
        attendance_rate = calculate_attendance_percentage(
            present_count, wfh_count, half_day_count, working_pool, decimals=1, when_no_working_days=0.0
        ) if marked_total > 0 else 0.0

        summary = DashboardSummary(
            total_employees=total_employees,
            active_employees=active_employees,
            present_today=present_count,
            absent_today=absent_count,
            leave_today=leave_count,
            week_off_today=week_off_count,
            half_day_today=half_day_count,
            holiday_today=holiday_count,
            wfh_today=wfh_count,
            unmarked_today=unmarked_count,
            attendance_rate=min(100.0, attendance_rate),
            selected_date=today
        )

        # 3. Last 7 Days Trend
        trends = []
        for i in range(6, -1, -1):
            d = today - timedelta(days=i)
            d_records = db.query(Attendance).join(Employee).filter(
                Attendance.attendance_date == d,
                Employee.deleted_at.is_(None),
                Employee.status == EmployeeStatus.ACTIVE,
                or_(Employee.joining_date.is_(None), Employee.joining_date <= d)
            ).all()

            p_cnt, wfh_cnt, hd_cnt = count_effective_present_from_statuses(r.status for r in d_records)
            ab = sum(1 for r in d_records if r.status == AttendanceStatus.ABSENT)
            lv = sum(1 for r in d_records if r.status == AttendanceStatus.LEAVE)
            d_non_work = sum(1 for r in d_records if r.status in (AttendanceStatus.WEEK_OFF, AttendanceStatus.HOLIDAY, AttendanceStatus.LEAVE))
            d_working = max(0, len(d_records) - d_non_work)
            rate = calculate_attendance_percentage(p_cnt, wfh_cnt, hd_cnt, d_working, decimals=1, when_no_working_days=0.0) if d <= today else 0.0
            p = p_cnt + wfh_cnt
            hd = hd_cnt

            trends.append(
                AttendanceTrendPoint(
                    date=d,
                    formatted_date=d.strftime("%b %d"),
                    present=p + hd,
                    absent=ab,
                    leave=lv,
                    attendance_rate=rate
                )
            )

        # 4. Department breakdown
        dept_stats = []
        departments = db.query(Department).filter(Department.is_active.is_(True)).all()
        for dept in departments:
            dept_active_emps = db.query(Employee).filter(
                Employee.department_id == dept.id,
                Employee.deleted_at.is_(None),
                Employee.status == EmployeeStatus.ACTIVE,
                or_(Employee.joining_date.is_(None), Employee.joining_date <= today)
            ).count()

            if dept_active_emps == 0:
                continue

            dept_records = db.query(Attendance).join(Employee).filter(
                Attendance.attendance_date == today,
                Employee.department_id == dept.id,
                Employee.deleted_at.is_(None),
                Employee.status == EmployeeStatus.ACTIVE
            ).all()

            d_p_only, d_wfh_only, d_hd_only = count_effective_present_from_statuses(r.status for r in dept_records)
            d_pres = d_p_only + d_wfh_only + d_hd_only
            d_abs = sum(1 for r in dept_records if r.status == AttendanceStatus.ABSENT)
            d_lv = sum(1 for r in dept_records if r.status == AttendanceStatus.LEAVE)
            d_excl = {
                r.employee_id for r in dept_records
                if r.status in (AttendanceStatus.WEEK_OFF, AttendanceStatus.HOLIDAY, AttendanceStatus.LEAVE)
            }
            d_working_pool = 0 if is_today_non_working else max(0, dept_active_emps - len(d_excl))
            d_rate = calculate_attendance_percentage(
                d_p_only, d_wfh_only, d_hd_only, d_working_pool, decimals=1, when_no_working_days=0.0
            ) if dept_records else 0.0

            dept_stats.append(
                DepartmentAttendanceStat(
                    department_id=dept.id,
                    department_name=dept.name,
                    total_employees=dept_active_emps,
                    present=d_pres,
                    absent=d_abs,
                    leave=d_lv,
                    attendance_rate=d_rate
                )
            )

        # 5. Pending Leaves
        pending_leaves_db = db.query(Leave).filter(
            Leave.status == LeaveStatus.PENDING
        ).order_by(Leave.created_at.desc()).limit(5).all()

        pending_leaves = [
            LeaveResponse(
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
                    "status": l.employee.status
                },
                created_at=l.created_at,
                updated_at=l.updated_at
            )
            for l in pending_leaves_db
        ]

        # 6. Recent Activity (ADMIN only — audit feed is restricted)
        recent_activities = []
        if include_audit_logs:
            recent_logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(8).all()
            recent_activities = [
                RecentActivityItem(
                    id=log.id,
                    action=log.action,
                    description=log.description,
                    user_name=log.user.full_name if log.user else "System",
                    timestamp=log.timestamp.strftime("%Y-%m-%d %H:%M")
                )
                for log in recent_logs
            ]

        return DashboardData(
            summary=summary,
            trends=trends,
            department_stats=dept_stats,
            pending_leaves=pending_leaves,
            recent_activities=recent_activities
        )
