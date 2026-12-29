import csv
import html
import io
import json
import calendar
from datetime import date, datetime, timedelta, timezone
from typing import List, Optional, Dict, Any
from sqlalchemy.orm import Session
from sqlalchemy import and_
from app.models.attendance import Attendance, AttendanceStatus
from app.models.employee import Employee
from app.models.department import Department
from app.models.holiday import Holiday
from app.schemas.report import AttendanceReportRow, ReportFilter, EmployeeAttendanceSummaryRow
from app.core.attendance_calc import (
    calculate_attendance_percentage,
    count_effective_present_from_statuses,
    get_setting_value as get_canonical_setting,
    is_counted_working_day,
    parse_weekly_off_days,
)
from app.core.timezone import get_current_date

import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter


class ReportService:
    @staticmethod
    def get_attendance_report(
        db: Session,
        filters: ReportFilter
    ) -> List[AttendanceReportRow]:
        """Build a report matrix without creating attendance rows in the database."""
        employees_query = db.query(Employee).filter(Employee.deleted_at.is_(None))
        if filters.department_id:
            employees_query = employees_query.filter(Employee.department_id == filters.department_id)
        if filters.employee_id:
            employees_query = employees_query.filter(Employee.id == filters.employee_id)
        employees = employees_query.order_by(Employee.employee_id.asc()).all()

        emp_ids = [employee.id for employee in employees]
        records = db.query(Attendance).filter(
            Attendance.attendance_date >= filters.start_date,
            Attendance.attendance_date <= filters.end_date,
            Attendance.employee_id.in_(emp_ids)
        ).all() if emp_ids else []

        record_map = {(record.employee_id, record.attendance_date): record for record in records}
        holidays = {
            holiday.date: holiday.name
            for holiday in db.query(Holiday).filter(
                Holiday.date >= filters.start_date,
                Holiday.date <= filters.end_date,
                Holiday.is_active.is_(True)
            ).all()
        }
        weekly_offs = [
            day.strip() for day in ReportService._setting_value(db, "weekly_off_days", "Saturday,Sunday").split(",")
        ]
        today = get_current_date()
        rows = []

        for employee in employees:
            current_date = filters.start_date
            while current_date <= filters.end_date:
                record = record_map.get((employee.id, current_date))
                status_value = record.status if record else None
                remarks = record.remarks if record else ""
                check_in = record.check_in_time.strftime("%H:%M") if record and record.check_in_time else "-"
                check_out = record.check_out_time.strftime("%H:%M") if record and record.check_out_time else "-"
                total_hours = record.total_hours if record else 0.0
                overtime_hours = record.overtime_hours if record else 0.0
                late_minutes = record.late_minutes if record else 0
                early_departure_minutes = record.early_departure_minutes if record else 0

                if employee.joining_date and current_date < employee.joining_date:
                    status_value = AttendanceStatus.NO_DATA
                    remarks = "Employee had not joined the organization on this date."
                    check_in = check_out = "-"
                    total_hours = overtime_hours = 0.0
                    late_minutes = early_departure_minutes = 0
                elif not record and current_date <= today:
                    day_name = calendar.day_name[current_date.weekday()]
                    if current_date in holidays:
                        status_value = AttendanceStatus.HOLIDAY
                        remarks = f"Holiday: {holidays[current_date]}"
                    elif day_name in weekly_offs:
                        status_value = AttendanceStatus.WEEK_OFF
                        remarks = "Weekly Off"
                    else:
                        status_value = AttendanceStatus.ABSENT

                if status_value and (not filters.status or status_value == filters.status):
                    rows.append(AttendanceReportRow(
                        employee_code=employee.employee_id,
                        employee_name=employee.full_name,
                        department_name=employee.department.name if employee.department else "General / Unassigned",
                        designation=employee.designation or "Staff",
                        attendance_date=current_date,
                        status=status_value,
                        check_in=check_in,
                        check_out=check_out,
                        total_hours=float(total_hours or 0.0),
                        overtime_hours=float(overtime_hours or 0.0),
                        late_minutes=int(late_minutes or 0),
                        early_departure_minutes=int(early_departure_minutes or 0),
                        remarks=remarks or ""
                    ))
                current_date += timedelta(days=1)

        return sorted(rows, key=lambda row: (
            row.department_name or "", row.employee_code, row.attendance_date
        ))

    @staticmethod
    def _setting_value(db: Session, key: str, default: str) -> str:
        return get_canonical_setting(db, key, default)

    @staticmethod
    def _sanitize_csv_cell(value: Any) -> Any:
        """Prevent CSV/spreadsheet formula injection by prefixing risky leading chars."""
        if isinstance(value, str) and value and value[0] in ("=", "+", "-", "@", "\t", "\r"):
            return f"'{value}"
        return value

    @staticmethod
    def export_attendance_csv(
        db: Session,
        filters: ReportFilter
    ) -> io.StringIO:
        """Generate formatted CSV export of attendance report organized by department."""
        rows = ReportService.get_attendance_report(db, filters)

        output = io.StringIO()
        writer = csv.writer(output, quoting=csv.QUOTE_MINIMAL)

        # Header
        writer.writerow([
            "Department",
            "Employee ID",
            "Employee Name",
            "Designation",
            "Date",
            "Status",
            "Punch In",
            "Punch Out",
            "Total Hours",
            "Overtime (Hrs)",
            "Late (Mins)",
            "Early Departure (Mins)",
            "Remarks"
        ])

        for row in rows:
            writer.writerow([
                ReportService._sanitize_csv_cell(row.department_name),
                ReportService._sanitize_csv_cell(row.employee_code),
                ReportService._sanitize_csv_cell(row.employee_name),
                ReportService._sanitize_csv_cell(row.designation),
                row.attendance_date.strftime("%Y-%m-%d"),
                ReportService._sanitize_csv_cell(row.status),
                ReportService._sanitize_csv_cell(row.check_in),
                ReportService._sanitize_csv_cell(row.check_out),
                f"{row.total_hours:.2f}",
                f"{row.overtime_hours:.2f}",
                row.late_minutes,
                row.early_departure_minutes,
                ReportService._sanitize_csv_cell(row.remarks)
            ])

        output.seek(0)
        return output

    @staticmethod
    def export_attendance_excel(
        db: Session,
        filters: ReportFilter
    ) -> io.BytesIO:
        """
        Generate a premium, Department-Wise grouped Excel (.xlsx) workbook.
        Features:
        - Department Section Grouping with colored headers
        - Individual Employee Punch-In & Punch-Out records
        - Department Subtotals (Records, Worked Hours, Overtime)
        - Grand Organization Total Row
        - Sheet 2: Department KPI Summary Dashboard
        """
        rows = ReportService.get_attendance_report(db, filters)

        wb = openpyxl.Workbook()
        
        # -------------------------------------------------------------
        # SHEET 1: Department-Wise Punch & Attendance Statement
        # -------------------------------------------------------------
        ws1 = wb.active
        ws1.title = "Department Attendance"
        ws1.sheet_view.showGridLines = True

        # Color & Font Definitions
        title_font = Font(name="Calibri", size=15, bold=True, color="1E3A8A")
        sub_font = Font(name="Calibri", size=10, italic=True, color="64748B")
        
        dept_header_font = Font(name="Calibri", size=12, bold=True, color="FFFFFF")
        dept_header_fill = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid") # Dark Slate
        
        col_header_font = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
        col_header_fill = PatternFill(start_color="2563EB", end_color="2563EB", fill_type="solid") # Royal Blue
        
        subtotal_font = Font(name="Calibri", size=10, bold=True, color="0F172A")
        subtotal_fill = PatternFill(start_color="E2E8F0", end_color="E2E8F0", fill_type="solid") # Light Slate
        
        grand_total_font = Font(name="Calibri", size=11, bold=True, color="FFFFFF")
        grand_total_fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid") # Midnight Navy
        
        data_font = Font(name="Calibri", size=10, color="1E293B")
        mono_font = Font(name="Consolas", size=9, color="334155")
        
        border_thin = Border(
            left=Side(style="thin", color="CBD5E1"),
            right=Side(style="thin", color="CBD5E1"),
            top=Side(style="thin", color="CBD5E1"),
            bottom=Side(style="thin", color="CBD5E1")
        )
        
        border_double_bottom = Border(
            left=Side(style="thin", color="CBD5E1"),
            right=Side(style="thin", color="CBD5E1"),
            top=Side(style="thin", color="CBD5E1"),
            bottom=Side(style="double", color="0F172A")
        )

        status_fills = {
            "PRESENT": PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid"),
            "ABSENT": PatternFill(start_color="FFE4E6", end_color="FFE4E6", fill_type="solid"),
            "LEAVE": PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid"),
            "HALF_DAY": PatternFill(start_color="FFEDD5", end_color="FFEDD5", fill_type="solid"),
            "WEEK_OFF": PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid"),
            "HOLIDAY": PatternFill(start_color="F3E8FF", end_color="F3E8FF", fill_type="solid"),
            "WORK_FROM_HOME": PatternFill(start_color="CFFAFE", end_color="CFFAFE", fill_type="solid"),
            "NO DATA": PatternFill(start_color="E2E8F0", end_color="E2E8F0", fill_type="solid"),
        }

        # 1. Title Banner
        ws1["A1"] = "ShiftHorizon — Department Attendance & Punch Statement"
        ws1["A1"].font = title_font
        ws1["A2"] = f"Period: {filters.start_date.strftime('%d-%b-%Y')} to {filters.end_date.strftime('%d-%b-%Y')} | Generated: {datetime.now().strftime('%d-%b-%Y %H:%M')} | Total Records: {len(rows)}"
        ws1["A2"].font = sub_font
        ws1.row_dimensions[1].height = 24
        ws1.row_dimensions[2].height = 18

        headers = [
            "Employee ID",
            "Employee Name",
            "Designation",
            "Date",
            "Status",
            "Punch In",
            "Punch Out",
            "Total Hours",
            "Overtime (Hrs)",
            "Late (Mins)",
            "Early Dep (Mins)",
            "Remarks / Notes"
        ]

        # Group rows by Department
        dept_groups: Dict[str, List[AttendanceReportRow]] = {}
        for r in rows:
            dname = r.department_name or "General / Unassigned"
            if dname not in dept_groups:
                dept_groups[dname] = []
            dept_groups[dname].append(r)

        current_row = 4
        grand_total_hours = 0.0
        grand_total_ot = 0.0

        if not dept_groups:
            # Handle empty state
            ws1.cell(row=current_row, column=1, value="No attendance records found for the selected period.").font = sub_font
            current_row += 2
        else:
            for dept_name, dept_rows in dept_groups.items():
                dept_hours_sum = sum((r.total_hours or 0.0) for r in dept_rows)
                dept_ot_sum = sum((r.overtime_hours or 0.0) for r in dept_rows)
                grand_total_hours += dept_hours_sum
                grand_total_ot += dept_ot_sum

                # --- Department Banner Header ---
                ws1.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=len(headers))
                dept_banner_cell = ws1.cell(row=current_row, column=1)
                dept_banner_cell.value = f"  🏢 DEPARTMENT: {dept_name.upper()}  ({len(dept_rows)} Records)"
                dept_banner_cell.font = dept_header_font
                dept_banner_cell.fill = dept_header_fill
                dept_banner_cell.alignment = Alignment(horizontal="left", vertical="center")
                ws1.row_dimensions[current_row].height = 26

                for col_idx in range(1, len(headers) + 1):
                    ws1.cell(row=current_row, column=col_idx).border = border_thin
                current_row += 1

                # --- Column Headers for this department ---
                ws1.row_dimensions[current_row].height = 22
                for col_idx, h_text in enumerate(headers, 1):
                    c = ws1.cell(row=current_row, column=col_idx, value=h_text)
                    c.font = col_header_font
                    c.fill = col_header_fill
                    c.alignment = Alignment(horizontal="center", vertical="center")
                    c.border = border_thin
                current_row += 1

                # --- Employee Records & Punches ---
                for r in dept_rows:
                    ws1.row_dimensions[current_row].height = 20
                    
                    c1 = ws1.cell(row=current_row, column=1, value=str(r.employee_code or "N/A"))
                    c1.font = mono_font
                    c1.alignment = Alignment(horizontal="center", vertical="center")

                    c2 = ws1.cell(row=current_row, column=2, value=str(r.employee_name or "N/A"))
                    c2.font = data_font
                    c2.alignment = Alignment(horizontal="left", vertical="center")

                    c3 = ws1.cell(row=current_row, column=3, value=str(r.designation or "Staff"))
                    c3.font = data_font
                    c3.alignment = Alignment(horizontal="left", vertical="center")

                    c4 = ws1.cell(row=current_row, column=4, value=r.attendance_date.strftime("%Y-%m-%d"))
                    c4.font = mono_font
                    c4.alignment = Alignment(horizontal="center", vertical="center")

                    c5 = ws1.cell(row=current_row, column=5, value=str(r.status or "NO DATA"))
                    c5.font = Font(name="Calibri", size=9, bold=True)
                    c5.alignment = Alignment(horizontal="center", vertical="center")
                    if r.status in status_fills:
                        c5.fill = status_fills[r.status]

                    # Punch In / Check-In
                    c6 = ws1.cell(row=current_row, column=6, value=str(r.check_in or "-"))
                    c6.font = mono_font
                    c6.alignment = Alignment(horizontal="center", vertical="center")

                    # Punch Out / Check-Out
                    c7 = ws1.cell(row=current_row, column=7, value=str(r.check_out or "-"))
                    c7.font = mono_font
                    c7.alignment = Alignment(horizontal="center", vertical="center")

                    # Hours & Overtime
                    c8 = ws1.cell(row=current_row, column=8, value=round(float(r.total_hours or 0.0), 2))
                    c8.font = data_font
                    c8.alignment = Alignment(horizontal="right", vertical="center")
                    c8.number_format = "0.00"

                    c9 = ws1.cell(row=current_row, column=9, value=round(float(r.overtime_hours or 0.0), 2))
                    c9.font = data_font
                    c9.alignment = Alignment(horizontal="right", vertical="center")
                    c9.number_format = "0.00"

                    late_val = int(r.late_minutes or 0)
                    c10 = ws1.cell(row=current_row, column=10, value=late_val if late_val > 0 else "-")
                    c10.font = data_font
                    c10.alignment = Alignment(horizontal="right", vertical="center")

                    early_val = int(r.early_departure_minutes or 0)
                    c11 = ws1.cell(row=current_row, column=11, value=early_val if early_val > 0 else "-")
                    c11.font = data_font
                    c11.alignment = Alignment(horizontal="right", vertical="center")

                    c12 = ws1.cell(row=current_row, column=12, value=str(r.remarks or ""))
                    c12.font = sub_font
                    c12.alignment = Alignment(horizontal="left", vertical="center")

                    for col_idx in range(1, len(headers) + 1):
                        ws1.cell(row=current_row, column=col_idx).border = border_thin
                    
                    current_row += 1

                # --- Department Subtotal Row ---
                ws1.row_dimensions[current_row].height = 22
                ws1.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=7)
                sub_label_cell = ws1.cell(row=current_row, column=1)
                sub_label_cell.value = f"  Subtotal: {dept_name} ({len(dept_rows)} Records)"
                sub_label_cell.font = subtotal_font
                sub_label_cell.alignment = Alignment(horizontal="left", vertical="center")

                c_sub_h = ws1.cell(row=current_row, column=8, value=round(float(dept_hours_sum), 2))
                c_sub_h.font = subtotal_font
                c_sub_h.alignment = Alignment(horizontal="right", vertical="center")
                c_sub_h.number_format = "0.00"

                c_sub_ot = ws1.cell(row=current_row, column=9, value=round(float(dept_ot_sum), 2))
                c_sub_ot.font = subtotal_font
                c_sub_ot.alignment = Alignment(horizontal="right", vertical="center")
                c_sub_ot.number_format = "0.00"

                for col_idx in range(1, len(headers) + 1):
                    cell = ws1.cell(row=current_row, column=col_idx)
                    cell.fill = subtotal_fill
                    cell.border = border_thin

                current_row += 2  # Leave an aesthetic gap between departments

            # --- Grand Total Footer Row ---
            ws1.row_dimensions[current_row].height = 26
            ws1.merge_cells(start_row=current_row, start_column=1, end_row=current_row, end_column=7)
            grand_label_cell = ws1.cell(row=current_row, column=1)
            grand_label_cell.value = f"  ★ GRAND TOTAL: ALL DEPARTMENTS ({len(rows)} Total Records)"
            grand_label_cell.font = grand_total_font
            grand_label_cell.alignment = Alignment(horizontal="left", vertical="center")

            c_gt_h = ws1.cell(row=current_row, column=8, value=round(float(grand_total_hours), 2))
            c_gt_h.font = grand_total_font
            c_gt_h.alignment = Alignment(horizontal="right", vertical="center")
            c_gt_h.number_format = "0.00"

            c_gt_ot = ws1.cell(row=current_row, column=9, value=round(float(grand_total_ot), 2))
            c_gt_ot.font = grand_total_font
            c_gt_ot.alignment = Alignment(horizontal="right", vertical="center")
            c_gt_ot.number_format = "0.00"

            for col_idx in range(1, len(headers) + 1):
                cell = ws1.cell(row=current_row, column=col_idx)
                cell.fill = grand_total_fill
                cell.border = border_double_bottom

        # Column widths for Sheet 1
        col_widths = {
            "A": 16, # ID
            "B": 26, # Name
            "C": 22, # Designation
            "D": 14, # Date
            "E": 16, # Status
            "F": 14, # Punch In
            "G": 14, # Punch Out
            "H": 15, # Total Hours
            "I": 15, # Overtime
            "J": 13, # Late
            "K": 15, # Early Dep
            "L": 28  # Remarks
        }
        for col_letter, width in col_widths.items():
            ws1.column_dimensions[col_letter].width = width

        # -------------------------------------------------------------
        # SHEET 2: Department KPI Summary Dashboard
        # -------------------------------------------------------------
        ws2 = wb.create_sheet(title="Department KPI Summary")
        ws2.sheet_view.showGridLines = True

        ws2["A1"] = "Department Attendance KPI Summary"
        ws2["A1"].font = title_font
        ws2["A2"] = f"Summary Period: {filters.start_date.strftime('%d-%b-%Y')} to {filters.end_date.strftime('%d-%b-%Y')}"
        ws2["A2"].font = sub_font

        kpi_headers = [
            "Department Name",
            "Total Records",
            "Present",
            "Absent",
            "Leave",
            "Half Day",
            "WFH / Other",
            "Attendance Rate (%)",
            "Total Worked Hours",
            "Overtime Hours"
        ]

        ws2.row_dimensions[4].height = 24
        for col_idx, h_text in enumerate(kpi_headers, 1):
            c = ws2.cell(row=4, column=col_idx, value=h_text)
            c.font = col_header_font
            c.fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
            c.alignment = Alignment(horizontal="center", vertical="center")
            c.border = border_thin

        kpi_row = 5
        for dept_name, dept_rows in dept_groups.items():
            ws2.row_dimensions[kpi_row].height = 20
            
            p_cnt = sum(1 for r in dept_rows if r.status == AttendanceStatus.PRESENT)
            a_cnt = sum(1 for r in dept_rows if r.status == AttendanceStatus.ABSENT)
            l_cnt = sum(1 for r in dept_rows if r.status == AttendanceStatus.LEAVE)
            hd_cnt = sum(1 for r in dept_rows if r.status == AttendanceStatus.HALF_DAY)
            wfh_cnt = sum(1 for r in dept_rows if r.status in [AttendanceStatus.WORK_FROM_HOME, AttendanceStatus.HOLIDAY, AttendanceStatus.WEEK_OFF])
            
            total_recs = sum(1 for r in dept_rows if r.status != AttendanceStatus.NO_DATA)
            today_ref = get_current_date()
            p_only, wfh_only, hd_only = count_effective_present_from_statuses(r.status for r in dept_rows)
            working_recs = sum(
                1 for r in dept_rows
                if r.status not in (
                    AttendanceStatus.NO_DATA,
                    AttendanceStatus.HOLIDAY,
                    AttendanceStatus.WEEK_OFF,
                    AttendanceStatus.LEAVE,
                ) and r.attendance_date <= today_ref
            )
            att_rate = calculate_attendance_percentage(
                p_only, wfh_only, hd_only, working_recs, decimals=1, when_no_working_days=0.0
            )
            
            d_hours = sum((r.total_hours or 0.0) for r in dept_rows)
            d_ot = sum((r.overtime_hours or 0.0) for r in dept_rows)

            ws2.cell(row=kpi_row, column=1, value=dept_name).font = Font(name="Calibri", size=10, bold=True)
            ws2.cell(row=kpi_row, column=2, value=total_recs).alignment = Alignment(horizontal="center")
            ws2.cell(row=kpi_row, column=3, value=p_cnt).alignment = Alignment(horizontal="center")
            ws2.cell(row=kpi_row, column=4, value=a_cnt).alignment = Alignment(horizontal="center")
            ws2.cell(row=kpi_row, column=5, value=l_cnt).alignment = Alignment(horizontal="center")
            ws2.cell(row=kpi_row, column=6, value=hd_cnt).alignment = Alignment(horizontal="center")
            ws2.cell(row=kpi_row, column=7, value=wfh_cnt).alignment = Alignment(horizontal="center")
            
            rate_cell = ws2.cell(row=kpi_row, column=8, value=f"{att_rate:.1f}%")
            rate_cell.alignment = Alignment(horizontal="right")
            rate_cell.font = Font(name="Calibri", size=10, bold=True, color="166534" if att_rate >= 80 else "991B1B")

            h_c = ws2.cell(row=kpi_row, column=9, value=round(float(d_hours), 2))
            h_c.alignment = Alignment(horizontal="right")
            h_c.number_format = "0.00"

            ot_c = ws2.cell(row=kpi_row, column=10, value=round(float(d_ot), 2))
            ot_c.alignment = Alignment(horizontal="right")
            ot_c.number_format = "0.00"

            for col_idx in range(1, len(kpi_headers) + 1):
                ws2.cell(row=kpi_row, column=col_idx).border = border_thin

            kpi_row += 1

        kpi_widths = {
            "A": 26, "B": 14, "C": 12, "D": 12, "E": 12,
            "F": 12, "G": 14, "H": 20, "I": 18, "J": 16
        }
        for col_letter, width in kpi_widths.items():
            ws2.column_dimensions[col_letter].width = width

        output = io.BytesIO()
        wb.save(output)
        output.seek(0)
        return output

    @staticmethod
    def export_attendance_json(
        db: Session,
        filters: ReportFilter
    ) -> str:
        """Generate structured JSON attendance export grouped by department."""
        rows = ReportService.get_attendance_report(db, filters)
        
        dept_map: Dict[str, List[Dict[str, Any]]] = {}
        records_list: List[Dict[str, Any]] = []
        for r in rows:
            dname = r.department_name or "General / Unassigned"
            if dname not in dept_map:
                dept_map[dname] = []
            row_dict = {
                "employee_code": r.employee_code,
                "employee_name": r.employee_name,
                "department_name": r.department_name,
                "designation": r.designation,
                "attendance_date": r.attendance_date.strftime("%Y-%m-%d"),
                "status": r.status,
                "punch_in": r.check_in,
                "punch_out": r.check_out,
                "total_hours": r.total_hours,
                "overtime_hours": r.overtime_hours,
                "late_minutes": r.late_minutes,
                "early_departure_minutes": r.early_departure_minutes,
                "remarks": r.remarks
            }
            dept_map[dname].append(row_dict)
            records_list.append(row_dict)

        data = {
            "metadata": {
                "title": "ShiftHorizon Attendance Statement",
                "start_date": str(filters.start_date),
                "end_date": str(filters.end_date),
                "total_records": len(rows),
                "generated_at": datetime.now(timezone.utc).isoformat()
            },
            "by_department": dept_map,
            "records": records_list,
            "all_records": records_list
        }
        return json.dumps(data, indent=2)

    @staticmethod
    def export_attendance_html(
        db: Session,
        filters: ReportFilter
    ) -> str:
        """Generate clean, printable HTML report view with CSS styles."""
        rows = ReportService.get_attendance_report(db, filters)
        
        html_content = f"""<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Attendance Statement ({filters.start_date} to {filters.end_date})</title>
    <style>
        body {{ font-family: Arial, sans-serif; margin: 20px; color: #1e293b; }}
        h1 {{ color: #1e3a8a; margin-bottom: 4px; }}
        .meta {{ font-size: 13px; color: #64748b; margin-bottom: 20px; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 10px; }}
        th, td {{ border: 1px solid #cbd5e1; padding: 8px; font-size: 12px; }}
        th {{ background-color: #2563eb; color: white; text-align: left; }}
        .dept-header {{ background-color: #1e293b; color: white; font-weight: bold; font-size: 13px; padding: 10px; }}
        .badge {{ padding: 2px 6px; border-radius: 4px; font-weight: bold; font-size: 11px; }}
        .PRESENT {{ background-color: #dcfce7; color: #166534; }}
        .ABSENT {{ background-color: #ffe4e6; color: #991b1b; }}
        .LEAVE {{ background-color: #fef3c7; color: #92400e; }}
        .HALF_DAY {{ background-color: #ffedd5; color: #9a3412; }}
        .WEEK_OFF {{ background-color: #f1f5f9; color: #475569; }}
        .HOLIDAY {{ background-color: #f3e8ff; color: #6b21a8; }}
        .WORK_FROM_HOME {{ background-color: #cffafe; color: #155e75; }}
        .NO_DATA {{ background-color: #e2e8f0; color: #64748b; }}
        @media print {{
            .no-print {{ display: none; }}
            body {{ margin: 0; }}
        }}
    </style>
</head>
<body>
    <div class="no-print" style="margin-bottom: 15px;">
        <button onclick="window.print()" style="padding: 8px 16px; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: bold;">🖨️ Print / Save as PDF</button>
    </div>
    <h1>ShiftHorizon Attendance Statement</h1>
    <div class="meta">
        <strong>Period:</strong> {filters.start_date.strftime('%d-%b-%Y')} to {filters.end_date.strftime('%d-%b-%Y')} | 
        <strong>Total Records:</strong> {len(rows)} | 
        <strong>Generated:</strong> {datetime.now().strftime('%d-%b-%Y %H:%M')}
    </div>
    <table>
        <thead>
            <tr>
                <th>Emp ID</th>
                <th>Employee Name</th>
                <th>Department</th>
                <th>Date</th>
                <th>Status</th>
                <th>Punch In</th>
                <th>Punch Out</th>
                <th>Total Hours</th>
                <th>Remarks</th>
            </tr>
        </thead>
        <tbody>
"""
        for r in rows:
            emp_code = html.escape(str(r.employee_code or ""))
            emp_name = html.escape(str(r.employee_name or ""))
            dept_name = html.escape(str(r.department_name or ""))
            status_text = html.escape(str(r.status or ""))
            status_class = html.escape(str(r.status or "").replace(" ", "_"))
            check_in = html.escape(str(r.check_in or ""))
            check_out = html.escape(str(r.check_out or ""))
            remarks = html.escape(str(r.remarks or ""))
            html_out_row = f"""
            <tr>
                <td><code>{emp_code}</code></td>
                <td>{emp_name}</td>
                <td>{dept_name}</td>
                <td>{r.attendance_date.strftime('%Y-%m-%d')}</td>
                <td><span class="badge {status_class}">{status_text}</span></td>
                <td>{check_in}</td>
                <td>{check_out}</td>
                <td style="text-align: right;">{r.total_hours:.2f}h</td>
                <td><small>{remarks}</small></td>
            </tr>
"""
            html_content += html_out_row
        html_content += """
        </tbody>
    </table>
</body>
</html>
"""
        return html_content
