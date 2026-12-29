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
  Wifi,
} from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';
import AnimatedContent from '../components/common/AnimatedContent';
import AnimatedList from '../components/common/AnimatedList';
import { useTheme } from '../context/ThemeContext';

const features = [
  {
    icon: CalendarCheck,
    title: 'Daily & Bulk Attendance Tracking',
    description:
      'Mark employee presence, absences, half-days, work-from-home, holidays, and weekly offs individually or in bulk with duplicate-date prevention.',
  },
  {
    icon: Clock,
    title: 'Working Hours, Overtime & Late Tracking',
    description:
      'Calculate total hours worked, overtime hours, late arrival minutes, and early departures automatically from configured shift rules and grace periods.',
  },
  {
    icon: CalendarDays,
    title: 'Leave Management & Calendar Sync',
    description:
      'Submit, review, approve, or reject casual, sick, emergency, annual, and other leave requests with automatic attendance sheet synchronization.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Department Reports & Analytics',
    description:
      'Filter attendance statements by date range, department, employee, or status and export in Excel, CSV, JSON, or printable HTML formats.',
  },
  {
    icon: Building2,
    title: 'Employee & Department Directory',
    description:
      'Maintain a centralized workforce directory with sequential employee codes, departments, lifecycle statuses, and monthly attendance calendars.',
  },
  {
    icon: Wifi,
    title: 'Offline Queue & Conflict Resolution',
    description:
      'Queue attendance changes while offline and synchronize when connectivity returns, with explicit conflict resolution instead of silent overwrites.',
  },
];

const securityItems = [
  {
    icon: ShieldCheck,
    title: 'Role-Based Access Control',
    description:
      'Backend-enforced authentication and role checks separate administrator operations from manager workforce workflows.',
  },
  {
    icon: History,
    title: 'Immutable Audit Logs',
    description:
      'Sign-ins, attendance corrections, leave decisions, and configuration changes are recorded with timestamps, IP addresses, and justifications.',
  },
  {
    icon: Database,
    title: 'Backup & Recovery Tools',
    description:
      'Administrators can generate database snapshots, download backups, and capture safety snapshots prior to restoring.',
  },
];

const quickOverviewItems = [
  { title: 'Daily Attendance Sheet', description: 'Single & bulk marking with duplicate-date prevention', meta: 'Core' },
  { title: 'Hours & Overtime Engine', description: 'Shift rules, late minutes & early departure math', meta: 'Auto' },
  { title: 'Leave Approval Sync', description: 'Overlap validation & automatic calendar sync', meta: 'Sync' },
  { title: 'Reports & Export', description: 'Excel (.xlsx), CSV, JSON & printable HTML', meta: '4 formats' },
  { title: 'Audit Trail & RBAC', description: 'Backend-verified roles & immutable action logs', meta: 'Secure' },
  { title: 'Offline Queue & Conflicts', description: 'IndexedDB queue with explicit conflict review', meta: 'Offline' },
];

export const Landing = () => {
  const { isDark } = useTheme();
  return (
    <div className="min-h-screen flex flex-col bg-bao-background text-bao-text-primary dark:bg-slate-950 dark:text-slate-100">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-16 sm:py-24 bg-gradient-to-b from-bao-cream/55 to-bao-background dark:from-bao-charcoal dark:to-[#181817]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <AnimatedContent
                className="lg:col-span-7"
                distance={48}
                direction="vertical"
                duration={0.75}
                ease="power3.out"
                blur={0}
                stagger={0.08}
                threshold={0.1}
              >
                <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-bao-cream text-bao-charcoal border border-bao-border dark:bg-bao-orange/15 dark:text-brand-200 dark:border-bao-orange/40 mb-6">
                  ShiftHorizon &middot; Smart Workforce Management
                </p>
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-bao-charcoal dark:text-white leading-tight">
                  ShiftHorizon AMS — Smart Workforce Management
                </h1>
                <p className="mt-5 text-lg text-bao-secondary dark:text-slate-300 leading-relaxed">
                  Manage employee attendance, daily check-ins, working hours, overtime, leave records, and department-wise attendance reports with ShiftHorizon AMS — built for administrators and managers.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-bao-orange text-white hover:bg-bao-orange-hover shadow-lg shadow-blue-500/20 transition-colors"
                  >
                    Open ShiftHorizon AMS
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  <Link
                    to="/features"
                    className="inline-flex items-center px-6 py-3 rounded-xl text-sm font-semibold bg-bao-background text-bao-charcoal border border-bao-border hover:bg-bao-cream dark:bg-bao-charcoal dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 transition-colors"
                  >
                    View All Features
                  </Link>
                </div>
              </AnimatedContent>

              <div className="lg:col-span-5 flex justify-center lg:justify-end">
                <AnimatedList
                  items={quickOverviewItems}
                  animation="pop"
                  theme={isDark ? 'dark' : 'light'}
                  width={420}
                  maxHeight={360}
                  radius={14}
                  gap={8}
                  stagger={0.05}
                  fadeSize={44}
                  frame
                  showGradients
                  displayScrollbar
                  selectOnHover
                  enableArrowNavigation
                  loop={false}
                  animateOnce
                  initialSelectedIndex={0}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules */}
        <section id="features" className="py-16 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div className="max-w-2xl">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Built for Daily Workforce Management
                </h2>
                <p className="mt-3 text-slate-600 dark:text-slate-400">
                  Organize employees, track attendance accurately, approve leave requests, and export structured reports without spreadsheets scattered across teams.
                </p>
              </div>
              <Link
                to="/features"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400 shrink-0"
              >
                Explore module details
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <AnimatedContent
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
              distance={36}
              direction="vertical"
              duration={0.65}
              ease="power3.out"
              stagger={0.07}
              threshold={0.1}
            >
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="h-full p-6 rounded-2xl bg-bao-surface dark:bg-bao-charcoal border border-bao-border/80 dark:border-slate-800"
                  >
                    <div className="w-10 h-10 rounded-xl bg-bao-orange/15 text-bao-orange flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-bao-charcoal dark:text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm text-bao-secondary dark:text-slate-400 leading-relaxed">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </AnimatedContent>
          </div>
        </section>

        {/* Workflow */}
        <section id="workflow" className="py-16 border-t border-slate-200/80 dark:border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                How ShiftHorizon AMS Works
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                All private workforce records stay protected behind authenticated administrator and manager accounts.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Step 1
                </span>
                <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                  Configure Shifts &amp; Departments
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Set up departments, employees, shift start and end times, break durations, grace periods, weekly offs, and company holidays.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Step 2
                </span>
                <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                  Track Daily Attendance &amp; Leave
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Mark daily check-ins and check-outs, apply audited corrections when needed, and approve leave requests synced to employee calendars.
                </p>
              </div>
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                  Step 3
                </span>
                <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">
                  Analyze &amp; Export Reports
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Review live dashboard metrics and export department-grouped attendance statements in Excel, CSV, JSON, or printable HTML.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="py-16 border-t border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                Security &amp; Accountability Built In
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-400">
                Employee records, attendance sheets, and exported reports are strictly private and require backend-verified authentication.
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

      <PublicFooter />
    </div>
  );
};
