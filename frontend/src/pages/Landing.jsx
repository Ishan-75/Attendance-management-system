import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Clock,
  CalendarDays,
  FileSpreadsheet,
  Building2,
  ShieldCheck,
  History,
  Database,
  ArrowRight,
  Sun,
  Moon,
  Wifi,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const features = [
  {
    icon: CalendarCheck,
    title: 'Daily & Bulk Attendance',
    description:
      'Record employee presence, absences, half-days, work-from-home, holidays, and weekly offs individually or in bulk with duplicate-date prevention.',
  },
  {
    icon: Clock,
    title: 'Automatic Hours & Overtime',
    description:
      'Compute total working hours, overtime hours, late arrival minutes, and early departures automatically based on configured shift rules.',
  },
  {
    icon: CalendarDays,
    title: 'Leave Management Sync',
    description:
      'Submit, approve, or reject casual, sick, emergency, annual, and other leave requests with automatic attendance sheet synchronization.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Department Reports & Exports',
    description:
      'Filter attendance statements by date range, department, employee, or status and export them in Excel, CSV, JSON, or printable HTML formats.',
  },
  {
    icon: Building2,
    title: 'Employees & Departments',
    description:
      'Maintain a centralized employee directory with unique employee codes, department assignments, lifecycle statuses, and monthly calendars.',
  },
  {
    icon: Wifi,
    title: 'Offline Queue & Conflict Review',
    description:
      'Queue changes while offline and synchronize when reconnected, with explicit conflict resolution instead of silent data overwrites.',
  },
];

const securityItems = [
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    description:
      'Backend-enforced authentication and role checks separate administrator operations from manager workflows.',
  },
  {
    icon: History,
    title: 'Audit Trail Logging',
    description:
      'Sign-ins, attendance corrections, leave decisions, and administrative changes are recorded with timestamps and justifications.',
  },
  {
    icon: Database,
    title: 'Backup & Recovery Tools',
    description:
      'Administrators can create database snapshots, download backups, and take safety snapshots before restoring.',
  },
];

export const Landing = () => {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <CalendarCheck className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              WorkforceHub
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#features" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Features
            </a>
            <a href="#workflow" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              How It Works
            </a>
            <a href="#security" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" /> : <Moon className="w-4 h-4" aria-hidden="true" />}
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-500/20 transition-colors"
            >
              Sign In
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-16 sm:py-24">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800 mb-6">
                Workforce Attendance &amp; Leave Operations
              </p>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
                Employee Attendance Management System
              </h1>
              <p className="mt-5 text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
                Manage employee attendance, daily check-ins, working hours, leave records and attendance reports with an efficient employee attendance management system built for administrators and managers.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-colors"
                >
                  Open Manager Portal
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href="#features"
                  className="inline-flex items-center px-6 py-3 rounded-xl text-sm font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors"
                >
                  Explore Features
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="py-16 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Built for Daily Attendance Operations
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                Everything needed to organize workforce schedules, track check-ins accurately, and produce clean attendance statements.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                  >
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section id="workflow" className="py-16 border-t border-slate-200/80 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Simple Attendance Workflow
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                Private workforce data stays protected behind authenticated administrator and manager accounts.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Step 1
                </span>
                <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                  Configure Departments &amp; Shifts
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Add departments, employees, shift start and end times, grace periods, weekly offs, and company holidays.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Step 2
                </span>
                <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                  Track Daily Attendance &amp; Leaves
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Mark daily check-ins, apply audited corrections when needed, and approve leave requests synced to the calendar.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Step 3
                </span>
                <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                  Review &amp; Export Reports
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Monitor attendance summaries on the dashboard and export department-wise statements in Excel, CSV, JSON, or HTML.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Security Section */}
        <section id="security" className="py-16 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Protected Access &amp; Accountability
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                Employee records, attendance sheets, and reports are never publicly accessible and require backend-verified authentication.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {securityItems.map((item) => {
                const Icon = item.icon;
                return (
                  <article
                    key={item.title}
                    className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                  >
                    <div className="w-10 h-10 rounded-xl bg-emerald-600/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800 py-8 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <p>WorkforceHub — Employee Attendance Management System</p>
          <div className="flex items-center gap-6">
            <a href="#features" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Features
            </a>
            <a href="#security" className="hover:text-slate-900 dark:hover:text-white transition-colors">
              Security
            </a>
            <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
