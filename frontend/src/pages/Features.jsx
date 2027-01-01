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

const SITE_URL = 'https://shifthorizon.vercel.app';

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    { '@type': 'ListItem', position: 2, name: 'Features', item: `${SITE_URL}/features` },
  ],
};

const modules = [
  {
    icon: CalendarCheck,
    title: 'Daily Employee Attendance Tracking',
    summary: 'Mark attendance for one employee or the whole team, without duplicate entries for a date.',
    bullets: [
      'Tracks present, absent, leave, half day, week off, holiday and work from home.',
      'Calculates working hours, overtime, late arrivals and early departures.',
      'Records a reason for every attendance correction.',
    ],
  },
  {
    icon: Users,
    title: 'Employee & Department Management',
    summary: 'One central directory for current and past staff, organised by department.',
    bullets: [
      'Gives each employee a sequential code, such as EMP-0001.',
      'Tracks active, inactive, on notice, resigned and terminated employees.',
      'Shows a monthly attendance calendar for each employee.',
    ],
  },
  {
    icon: CalendarDays,
    title: 'Employee Leave Management',
    summary: 'Leave requests and approvals connected directly to attendance records.',
    bullets: [
      'Supports casual, sick, emergency, annual and other leave types.',
      'Prevents overlapping leave applications.',
      'Updates attendance automatically when a leave request is approved.',
    ],
  },
  {
    icon: FileSpreadsheet,
    title: 'Attendance Reports & Analytics',
    summary: 'Dashboard figures and attendance reports you can export.',
    bullets: [
      'Filter by date range, department, employee and attendance status.',
      'Export to Excel (.xlsx), CSV, JSON and printable HTML.',
      'Protects exported files against unsafe spreadsheet formulas and HTML.',
    ],
  },
  {
    icon: SunMedium,
    title: 'Shift Rules & Holiday Calendar',
    summary: 'Set your organisation’s working rules without changing any code.',
    bullets: [
      'Configure shift times, breaks, full-day and half-day hours.',
      'Define overtime thresholds, grace periods and weekly off days.',
      'Manage company holidays that appear in attendance reports.',
    ],
  },
  {
    icon: Wifi,
    title: 'Offline Attendance Sync',
    summary: 'Keeps working through an unreliable internet connection.',
    bullets: [
      'Queues changes made offline in the browser.',
      'Keeps track of registered devices and synced operations.',
      'Flags sync conflicts for manual review.',
    ],
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access & Audit Trail',
    summary: 'Security rules enforced on the server.',
    bullets: [
      'Protects accounts with Argon2id password hashing, lockout and rate limiting.',
      'Separates access for administrators, managers and employees.',
      'Logs sign-ins, updates, corrections and system changes.',
    ],
  },
  {
    icon: Database,
    title: 'Database Backup & Recovery',
    summary: 'Built-in backup and restore tools for administrators.',
    bullets: [
      'Create and download database backups from the admin console.',
      'Takes a safety snapshot before restoring an earlier backup.',
      'Works with PostgreSQL, MySQL and SQLite.',
    ],
  },
];

export const Features = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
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
              Attendance Management System Features
            </h1>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              ShiftHorizon is employee attendance software for tracking daily attendance, managing leave, calculating working hours and exporting reports, with role-based access for every user.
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
                Sign in with your ShiftHorizon account to open your attendance workspace.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-blue-700 font-semibold text-sm hover:bg-blue-50 transition-colors shrink-0"
            >
              Sign In to ShiftHorizon
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};