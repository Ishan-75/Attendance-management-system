import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  Users,
  CalendarDays,
  FileSpreadsheet,
  ShieldCheck,
  Database,
  ArrowRight,
  ChevronRight,
  Wifi,
  SunMedium,
} from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import AnimatedContent from '../components/common/AnimatedContent';

const modules = [
  {
    icon: CalendarCheck,
    title: 'Attendance Management Engine',
    summary: 'Single and bulk daily marking with database-level duplicate-date protection.',
    bullets: [
      'Tracks PRESENT, ABSENT, LEAVE, HALF_DAY, WEEK_OFF, HOLIDAY, and WORK_FROM_HOME statuses.',
      'Automatically computes total hours, overtime hours, late minutes, and early departures.',
      'Supports audited attendance corrections with mandatory supervisor justification.',
    ],
  },
  {
    icon: Users,
    title: 'Employee & Department Management',
    summary: 'Centralized records for active and historical staff organized by department.',
    bullets: [
      'Sequential employee codes (for example, EMP-0001) with UUID identifiers for sync safety.',
      'Tracks lifecycle statuses including ACTIVE, INACTIVE, RESIGNED, TERMINATED, and ON_NOTICE.',
      'Includes per-employee monthly attendance calendar views and department assignments.',
    ],
  },
  {
    icon: CalendarDays,
    title: 'Leave Management & Automatic Sync',
    summary: 'End-to-end leave approval workflows synced directly to attendance records.',
    bullets: [
      'Supports CASUAL, SICK, EMERGENCY, ANNUAL, and OTHER leave types.',
      'Validates date ranges to prevent overlapping leave applications.',
      'Approving a leave request automatically updates attendance entries across the approved dates.',
    ],
  },
  {
    icon: FileSpreadsheet,
    title: 'Attendance Reports & Analytics',
    summary: 'Dashboard KPIs and multi-format exports built for operational review.',
    bullets: [
      'Filter statements by start/end date, department, employee, and attendance status.',
      'Export department-grouped Excel (.xlsx), CSV, JSON, and printable HTML statements.',
      'HTML exports escape user data and CSV exports neutralize spreadsheet formula prefixes.',
    ],
  },
  {
    icon: SunMedium,
    title: 'Shift Rules & Holiday Calendars',
    summary: 'Configurable organization policies without modifying application code.',
    bullets: [
      'Configure shift start/end times, break duration, full-day and half-day hour thresholds.',
      'Define overtime thresholds, grace periods, and standard weekly off days.',
      'Manage company holidays reflected automatically in attendance reporting.',
    ],
  },
  {
    icon: Wifi,
    title: 'Offline Queue & Conflict Review',
    summary: 'Designed for intermittent connectivity with explicit conflict handling.',
    bullets: [
      'Queues offline client operations locally using IndexedDB.',
      'Tracks registered client devices and sync operation idempotency.',
      'Surfaces sync conflicts for explicit manual review rather than silent overwrites.',
    ],
  },
  {
    icon: ShieldCheck,
    title: 'Security, Auth & Audit Trail',
    summary: 'Defense-in-depth protections enforced on the backend API.',
    bullets: [
      'Argon2id password hashing, JWT authentication, account lockout, and auth rate limiting.',
      'Role-based access separation between administrators and managers.',
      'Append-only audit trail recording logins, updates, corrections, and system changes.',
    ],
  },
  {
    icon: Database,
    title: 'Database Backups & Recovery',
    summary: 'Built-in administrative snapshot and recovery workflows.',
    bullets: [
      'Create downloadable database backups directly from the admin console.',
      'Automatically captures a safety snapshot before restoring a previous backup.',
      'Compatible with PostgreSQL, MySQL, and SQLite deployments via SQLAlchemy.',
    ],
  },
];

export const Features = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <PublicHeader />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Breadcrumb" className="mb-8 text-sm text-slate-500 dark:text-slate-400">
            <ol className="flex items-center gap-1.5">
              <li>
                <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400">
                  Home
                </Link>
              </li>
              <li aria-hidden="true">
                <ChevronRight className="w-4 h-4" />
              </li>
              <li className="text-slate-900 dark:text-white font-medium" aria-current="page">
                Features
              </li>
            </ol>
          </nav>

          <header className="max-w-3xl mb-12">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              ShiftHorizon AMS Features &amp; Modules
            </h1>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              Every module in ShiftHorizon AMS focuses on accurate attendance tracking, transparent leave management, exportable workforce reporting, and backend-enforced security.
            </p>
          </header>

          <AnimatedContent
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
            distance={36}
            direction="vertical"
            duration={0.65}
            ease="power3.out"
            stagger={0.06}
            threshold={0.05}
          >
            {modules.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.title}
                  className="h-full p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {mod.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    {mod.summary}
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-slate-700 dark:text-slate-300 list-disc list-inside">
                    {mod.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </AnimatedContent>

          <section className="mt-14 p-8 rounded-2xl bg-blue-600 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl font-bold">Ready to access your workspace?</h2>
              <p className="mt-1 text-blue-100 text-sm">
                Sign in with your administrator or manager account to open the ShiftHorizon AMS dashboard.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-blue-700 font-semibold text-sm hover:bg-blue-50 transition-colors shrink-0"
            >
              Sign In to ShiftHorizon AMS
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};
