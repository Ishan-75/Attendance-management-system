import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { meApi } from '../api/meApi';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Table } from '../components/common/Table';
import { SkeletonLoader } from '../components/common/SkeletonLoader';
import {
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  Clock,
  Percent,
  CheckCircle2,
  XCircle,
  CalendarDays,
  Link2Off,
  SunMedium,
} from 'lucide-react';

const STATUS_CELL_STYLES = {
  PRESENT: 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300',
  WORK_FROM_HOME: 'bg-cyan-50 border-cyan-200 text-cyan-700 dark:bg-cyan-950/60 dark:border-cyan-800 dark:text-cyan-300',
  HALF_DAY: 'bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-950/60 dark:border-orange-800 dark:text-orange-300',
  ABSENT: 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300',
  LEAVE: 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300',
  HOLIDAY: 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-300',
  WEEK_OFF: 'bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400',
  NO_DATA: 'bg-slate-50 border-dashed border-slate-200 text-slate-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-500',
};

const SHORT_STATUS = {
  PRESENT: 'P',
  WORK_FROM_HOME: 'WFH',
  HALF_DAY: 'HD',
  ABSENT: 'A',
  LEAVE: 'L',
  HOLIDAY: 'H',
  WEEK_OFF: 'WO',
  NO_DATA: '-',
};

export const MyAttendance = () => {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [loading, setLoading] = useState(true);
  const [linked, setLinked] = useState(true);
  const [calendarData, setCalendarData] = useState(null);
  const [records, setRecords] = useState([]);
  const [loadError, setLoadError] = useState('');

  const { isAdmin } = useAuth();
  const toast = useToast();

  const fetchMyAttendance = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const [calRes, recRes] = await Promise.all([
        meApi.getCalendar(year, month),
        meApi.getRecords({ limit: 31 }),
      ]);

      if (calRes.success && calRes.data) {
        setLinked(calRes.data.linked);
        setCalendarData(calRes.data.calendar);
      }
      if (recRes.success && recRes.data) {
        setRecords(recRes.data.records || []);
      }
    } catch (err) {
      const msg =
        err.response?.status === 404
          ? 'Self-service attendance API is not yet available on the server. Please deploy the latest backend update.'
          : err.response?.data?.message || err.response?.data?.detail || 'Failed to load your attendance';
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [year, month, toast]);

  useEffect(() => {
    fetchMyAttendance();
  }, [fetchMyAttendance]);

  const handlePrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  if (loading && !calendarData && linked) {
    return (
      <div className="space-y-6">
        <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg w-52 animate-pulse" />
        <SkeletonLoader rows={4} type="card" />
        <SkeletonLoader rows={6} type="table" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Attendance
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Personal read-only attendance calendar, percentage, and daily records
          </p>
        </div>
        <Card>
          <div className="py-10 text-center space-y-3">
            <p className="text-sm font-medium text-rose-700 dark:text-rose-300">{loadError}</p>
            <Button variant="outline" size="sm" onClick={fetchMyAttendance}>
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!linked) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Attendance
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Personal read-only attendance calendar, percentage, and daily records
          </p>
        </div>

        <Card>
          <div className="py-12 px-4 flex flex-col items-center text-center max-w-md mx-auto">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center mb-4">
              <Link2Off className="w-7 h-7 text-amber-600 dark:text-amber-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              No Employee Record Linked
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
              Your login account is not currently linked to an employee profile, so personal attendance records are unavailable.
              {isAdmin
                ? ' You can link your account to an employee record from User Accounts.'
                : ' Please ask an Administrator to link your user account to your employee record.'}
            </p>
            {isAdmin && (
              <Link to="/users" className="mt-5">
                <Button variant="primary" size="md">
                  Go to User Accounts
                </Button>
              </Link>
            )}
          </div>
        </Card>
      </div>
    );
  }

  const days = calendarData?.calendar_days || [];
  const firstDayOffset = days.length > 0 ? new Date(`${days[0].date}T00:00:00`).getDay() : 0;

  return (
    <div className="space-y-6">
      {/* Header & Month Navigation */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            My Attendance
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {calendarData
              ? `${calendarData.employee_name} (${calendarData.employee_code}) — Read-only personal attendance`
              : 'Read-only personal attendance calendar and history'}
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous month"
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <span className="min-w-[140px] text-center text-sm font-semibold text-slate-900 dark:text-white">
            {monthLabel}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            aria-label="Next month"
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {calendarData && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Attendance %
              </span>
              <Percent className="w-4 h-4 text-blue-600 dark:text-blue-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
              {calendarData.attendance_percentage}%
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {calendarData.total_working_days} working days
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Present
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
              {calendarData.present_days + (calendarData.work_from_home_days || 0)}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {calendarData.half_days || 0} half-day / {calendarData.work_from_home_days || 0} WFH
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Absent
              </span>
              <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
              {calendarData.absent_days}
            </div>
            <p className="text-xs text-slate-400 mt-1">Counted past days</p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Leave / Holidays
              </span>
              <CalendarDays className="w-4 h-4 text-amber-600 dark:text-amber-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
              {calendarData.leave_days}
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {calendarData.holiday_days} holidays • {calendarData.week_off_days} off
            </p>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Hours Worked
              </span>
              <Clock className="w-4 h-4 text-indigo-600 dark:text-indigo-400" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
              {calendarData.total_hours_worked}h
            </div>
            <p className="text-xs text-slate-400 mt-1">
              {calendarData.total_overtime_hours}h overtime
            </p>
          </Card>
        </div>
      )}

      {/* Monthly Calendar Grid */}
      <Card
        title="Monthly Calendar"
        subtitle="Future dates, company holidays, weekly offs, and approved leaves are excluded from working days"
        action={
          <Link to="/holidays" className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 flex items-center gap-1">
            <SunMedium className="w-3.5 h-3.5" aria-hidden="true" />
            Holidays
          </Link>
        }
      >
        <div className="grid grid-cols-7 gap-2 mb-2 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`pad-${i}`} className="h-16 sm:h-20 rounded-xl bg-transparent" />
          ))}
          {days.map((day) => {
            const dayNum = Number(day.date.split('-')[2]);
            const cellStyle =
              STATUS_CELL_STYLES[day.status] ||
              'bg-white border-slate-200 text-slate-400 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-500';
            const badgeText = day.status ? SHORT_STATUS[day.status] || day.status : '';
            const titleText = [
              day.date,
              day.status || 'Upcoming',
              day.holiday_name ? `Holiday: ${day.holiday_name}` : null,
              day.remarks || null,
            ]
              .filter(Boolean)
              .join(' — ');

            return (
              <div
                key={day.date}
                title={titleText}
                className={`h-16 sm:h-20 rounded-xl border p-2 flex flex-col justify-between transition-colors ${cellStyle}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{dayNum}</span>
                  {badgeText && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/60 dark:bg-black/20">
                      {badgeText}
                    </span>
                  )}
                </div>
                <div className="text-[10px] truncate opacity-80">
                  {day.holiday_name
                    ? day.holiday_name
                    : day.total_hours > 0
                    ? `${day.total_hours}h`
                    : day.is_weekend
                    ? 'Week Off'
                    : ''}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Recent Attendance Records Table */}
      <Card
        title="Recent Attendance Records"
        subtitle="Your latest recorded daily attendance logs (read-only)"
        bodyClassName="p-0"
      >
        {records.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400">
            No attendance records recorded yet.
          </div>
        ) : (
          <Table headers={['Date', 'Status', 'Check In', 'Check Out', 'Hours', 'Overtime', 'Remarks']}>
            {records.map((rec) => (
              <tr key={rec.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                <td className="py-3 px-4 pl-6 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {rec.attendance_date}
                </td>
                <td className="py-3 px-4">
                  <Badge variant={rec.status} size="sm" dot>
                    {rec.status}
                  </Badge>
                </td>
                <td className="py-3 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                  {rec.check_in_time || '-'}
                </td>
                <td className="py-3 px-4 text-xs font-mono text-slate-600 dark:text-slate-300">
                  {rec.check_out_time || '-'}
                </td>
                <td className="py-3 px-4 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {rec.total_hours || 0}h
                </td>
                <td className="py-3 px-4 text-xs text-slate-500">
                  {rec.overtime_hours > 0 ? `${rec.overtime_hours}h` : '-'}
                </td>
                <td className="py-3 px-4 pr-6 text-xs text-slate-500 dark:text-slate-400 max-w-xs truncate">
                  {rec.remarks || '-'}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  );
};
