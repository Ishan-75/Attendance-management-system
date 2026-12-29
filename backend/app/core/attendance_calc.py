"""
Shared attendance calculation and canonical shift settings helpers.

Single source of truth for:
- Canonical setting keys (preserving legacy alias keys already saved in older DBs)
- Working-day eligibility (excluding future dates, holidays, weekly offs, and approved leaves)
- Attendance percentage calculation used across calendars, dashboard, and reports
"""

from typing import Dict, Iterable, Optional, Set, Tuple
from datetime import date

from sqlalchemy.orm import Session

from app.models.attendance import AttendanceStatus
from app.models.setting import Setting


# Canonical key -> legacy alias keys checked as read-only fallback if canonical key is absent
LEGACY_SETTING_ALIASES: Dict[str, Tuple[str, ...]] = {
    "shift_start_time": ("work_start_time",),
    "shift_end_time": ("work_end_time",),
    "default_working_hours": ("work_hours_per_day",),
    "grace_period_minutes": ("late_grace_period_minutes",),
    "overtime_threshold_hours": ("default_working_hours", "work_hours_per_day"),
}

DEFAULT_SETTINGS = [
    ("company_name", "ShiftHorizon AMS", "Company or organization display name"),
    ("shift_start_time", "09:00", "Standard work shift start time (HH:MM)"),
    ("shift_end_time", "18:00", "Standard work shift end time (HH:MM)"),
    ("break_duration_minutes", "60", "Total lunch and break duration in minutes"),
    ("default_working_hours", "8.0", "Expected full-day working hours"),
    ("half_day_hours", "4.0", "Minimum hours required for half-day"),
    ("overtime_threshold_hours", "8.0", "Hours beyond which overtime compensation applies"),
    ("weekly_off_days", "Saturday,Sunday", "Standard weekly off days"),
    ("grace_period_minutes", "15", "Grace period in minutes before marked late"),
    ("admin_notification_email", "", "Primary admin email for alerts"),
]


def get_setting_value(db: Session, key: str, default: str) -> str:
    """
    Read a canonical setting value from the database.
    Falls back to known legacy alias keys if the canonical key is not stored yet,
    so values saved under older key names are preserved.
    """
    row = db.query(Setting).filter(Setting.key == key).first()
    if row is not None and row.value is not None and str(row.value).strip() != "":
        return str(row.value)

    for alias in LEGACY_SETTING_ALIASES.get(key, ()):
        alias_row = db.query(Setting).filter(Setting.key == alias).first()
        if alias_row is not None and alias_row.value is not None and str(alias_row.value).strip() != "":
            return str(alias_row.value)

    return default


def parse_weekly_off_days(raw_value: Optional[str]) -> Set[str]:
    """Normalize comma-separated weekday names to lowercase strings."""
    if not raw_value:
        return set()
    return {day.strip().lower() for day in raw_value.split(",") if day.strip()}


def is_counted_working_day(
    target_date: date,
    today: date,
    joining_date: Optional[date],
    holiday_dates: Set[date],
    weekly_off_days: Set[str],
    day_name: str,
    status_value: Optional[str] = None,
    has_approved_leave: bool = False,
) -> bool:
    """
    Determine whether a date counts toward working days in attendance percentage.

    Excludes:
    - dates prior to joining_date
    - future dates (target_date > today)
    - holidays (in holiday_dates or marked HOLIDAY)
    - weekly offs (day_name in weekly_off_days or marked WEEK_OFF)
    - approved leave (has_approved_leave or marked LEAVE)
    """
    if joining_date and target_date < joining_date:
        return False
    if target_date > today:
        return False
    if target_date in holiday_dates or status_value == AttendanceStatus.HOLIDAY:
        return False
    if day_name.strip().lower() in weekly_off_days or status_value == AttendanceStatus.WEEK_OFF:
        return False
    if has_approved_leave or status_value == AttendanceStatus.LEAVE:
        return False
    return True


def calculate_attendance_percentage(
    present_days: int,
    wfh_days: int,
    half_days: int,
    working_days: int,
    *,
    decimals: int = 2,
    when_no_working_days: float = 0.0,
) -> float:
    """
    Shared attendance percentage formula used across monthly calendar, dashboard, and reports.

    effective_present = present_days + wfh_days + (half_days * 0.5)
    percentage = clamp(effective_present / working_days * 100, 0, 100)
    """
    if working_days <= 0:
        return when_no_working_days
    effective_present = float(present_days) + float(wfh_days) + (float(half_days) * 0.5)
    pct = (effective_present / float(working_days)) * 100.0
    return round(max(0.0, min(100.0, pct)), decimals)


def count_effective_present_from_statuses(statuses: Iterable[Optional[str]]) -> Tuple[int, int, int]:
    """Return (present_days, wfh_days, half_days) from an iterable of attendance status strings."""
    present_days = 0
    wfh_days = 0
    half_days = 0
    for s in statuses:
        if s == AttendanceStatus.PRESENT:
            present_days += 1
        elif s == AttendanceStatus.WORK_FROM_HOME:
            wfh_days += 1
        elif s == AttendanceStatus.HALF_DAY:
            half_days += 1
    return present_days, wfh_days, half_days
