/**
 * Zero-dependency post-build static prerenderer for ShiftHorizon AMS public routes.
 * Generates unique static HTML files with route-specific SEO metadata, canonical URLs,
 * Open Graph / Twitter tags, JSON-LD, and semantic fallback HTML inside <div id="root">
 * so Googlebot receives complete crawlable HTML immediately without executing JavaScript.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const SITE_URL = 'https://shifthorizon.vercel.app';
const SITE_NAME = 'ShiftHorizon AMS';

const routes = [
  {
    routePath: '/',
    outFile: 'index.html',
    title: 'ShiftHorizon AMS — Employee Attendance Management System',
    description:
      'ShiftHorizon AMS is an employee attendance software and attendance management system for tracking daily check-ins, working hours, overtime, leave requests, and reports.',
    canonical: `${SITE_URL}/`,
    body: `
      <header style="border-bottom:1px solid #C3BDB9;padding:16px 24px;font-family:system-ui,sans-serif;background:#FEFEFE;">
        <nav aria-label="Primary navigation" style="max-width:960px;margin:0 auto;display:flex;gap:24px;align-items:center;">
          <a href="/" style="font-weight:700;color:#20201F;text-decoration:none;">ShiftHorizon AMS</a>
          <a href="/features" style="color:#5D5B5A;text-decoration:none;">Features</a>
          <a href="/about" style="color:#5D5B5A;text-decoration:none;">About</a>
          <a href="/login" style="margin-left:auto;color:#DA7A47;font-weight:600;text-decoration:none;">Sign In</a>
        </nav>
      </header>
      <main style="max-width:960px;margin:48px auto;padding:0 24px;font-family:system-ui,sans-serif;color:#20201F;">
        <p style="font-size:14px;font-weight:600;color:#DA7A47;margin-bottom:8px;">ShiftHorizon &middot; Smart Workforce Management</p>
        <h1>ShiftHorizon AMS — Smart Workforce Management</h1>
        <p style="font-size:18px;color:#475569;line-height:1.6;">
          Manage employee attendance, daily check-ins, working hours, overtime, leave records, and department-wise attendance reports with ShiftHorizon AMS — built for administrators and managers.
        </p>
        <p>
          <a href="/login">Open ShiftHorizon AMS</a> &middot;
          <a href="/features">View All Features</a>
        </p>
        <h2>Built for Daily Workforce Management</h2>
        <p>Organize employees, track attendance accurately, approve leave requests, and export structured reports without spreadsheets scattered across teams.</p>
        <ul>
          <li><strong>Daily &amp; Bulk Attendance Tracking:</strong> Mark employee presence, absences, half-days, work-from-home, holidays, and weekly offs individually or in bulk with duplicate-date prevention.</li>
          <li><strong>Working Hours, Overtime &amp; Late Tracking:</strong> Calculate total hours worked, overtime hours, late arrival minutes, and early departures automatically from configured shift rules and grace periods.</li>
          <li><strong>Leave Management &amp; Calendar Sync:</strong> Submit, review, approve, or reject casual, sick, emergency, annual, and other leave requests with automatic attendance sheet synchronization.</li>
          <li><strong>Department Reports &amp; Analytics:</strong> Filter attendance statements by date range, department, employee, or status and export in Excel, CSV, JSON, or printable HTML formats.</li>
          <li><strong>Employee &amp; Department Directory:</strong> Maintain a centralized workforce directory with sequential employee codes, departments, lifecycle statuses, and monthly attendance calendars.</li>
          <li><strong>Offline Queue &amp; Conflict Resolution:</strong> Queue attendance changes while offline and synchronize when connectivity returns, with explicit conflict resolution instead of silent overwrites.</li>
        </ul>
        <h2>How ShiftHorizon AMS Works</h2>
        <ol>
          <li><strong>Configure Shifts &amp; Departments:</strong> Set up departments, employees, shift start and end times, break durations, grace periods, weekly offs, and company holidays.</li>
          <li><strong>Track Daily Attendance &amp; Leave:</strong> Mark daily check-ins and check-outs, apply audited corrections when needed, and approve leave requests synced to employee calendars.</li>
          <li><strong>Analyze &amp; Export Reports:</strong> Review live dashboard metrics and export department-grouped attendance statements in Excel, CSV, JSON, or printable HTML.</li>
        </ol>
        <h2>Security &amp; Accountability Built In</h2>
        <ul>
          <li><strong>Role-Based Access Control:</strong> Backend-enforced authentication and role checks separate administrator operations from manager workforce workflows.</li>
          <li><strong>Immutable Audit Logs:</strong> Sign-ins, attendance corrections, leave decisions, and configuration changes are recorded with timestamps, IP addresses, and justifications.</li>
          <li><strong>Backup &amp; Recovery Tools:</strong> Administrators can generate database snapshots, download backups, and capture safety snapshots prior to restoring.</li>
        </ul>
        <p>
          <a href="/features">Explore module details</a> &middot;
          <a href="/about">About ShiftHorizon AMS</a> &middot;
          <a href="/login">Sign in to ShiftHorizon AMS</a>
        </p>
      </main>`,
  },
  {
    routePath: '/features',
    outFile: path.join('features', 'index.html'),
    title: 'Features & Modules | ShiftHorizon Attendance Management System',
    description:
      'Explore ShiftHorizon employee attendance software features: daily attendance tracking, working hours, overtime calculations, leave sync, reports, audit logs, and backups.',
    canonical: `${SITE_URL}/features`,
    body: `
      <header style="border-bottom:1px solid #e2e8f0;padding:16px 24px;font-family:system-ui,sans-serif;">
        <nav aria-label="Primary navigation" style="max-width:960px;margin:0 auto;display:flex;gap:24px;align-items:center;">
          <a href="/" style="font-weight:700;color:#0f172a;text-decoration:none;">ShiftHorizon AMS</a>
          <a href="/features" style="color:#2563eb;font-weight:600;text-decoration:none;">Features</a>
          <a href="/about" style="color:#475569;text-decoration:none;">About</a>
          <a href="/login" style="margin-left:auto;color:#2563eb;font-weight:600;text-decoration:none;">Sign In</a>
        </nav>
      </header>
      <main style="max-width:960px;margin:48px auto;padding:0 24px;font-family:system-ui,sans-serif;color:#0f172a;">
        <nav aria-label="Breadcrumb" style="font-size:14px;color:#64748b;margin-bottom:16px;">
          <a href="/" style="color:#64748b;">Home</a> / <span>Features</span>
        </nav>
        <h1>ShiftHorizon AMS Features &amp; Modules</h1>
        <p style="font-size:18px;color:#475569;line-height:1.6;">
          Every module in ShiftHorizon AMS focuses on accurate attendance tracking, transparent leave management, exportable workforce reporting, and backend-enforced security.
        </p>
        <h2>Attendance Management Engine</h2>
        <p>Single and bulk daily marking with database-level duplicate-date protection.</p>
        <ul>
          <li>Tracks PRESENT, ABSENT, LEAVE, HALF_DAY, WEEK_OFF, HOLIDAY, and WORK_FROM_HOME statuses.</li>
          <li>Automatically computes total hours, overtime hours, late minutes, and early departures.</li>
          <li>Supports audited attendance corrections with mandatory supervisor justification.</li>
        </ul>
        <h2>Employee &amp; Department Management</h2>
        <p>Centralized records for active and historical staff organized by department.</p>
        <ul>
          <li>Sequential employee codes (for example, EMP-0001) with UUID identifiers for sync safety.</li>
          <li>Tracks lifecycle statuses including ACTIVE, INACTIVE, RESIGNED, TERMINATED, and ON_NOTICE.</li>
          <li>Includes per-employee monthly attendance calendar views and department assignments.</li>
        </ul>
        <h2>Leave Management &amp; Automatic Sync</h2>
        <p>End-to-end leave approval workflows synced directly to attendance records.</p>
        <ul>
          <li>Supports CASUAL, SICK, EMERGENCY, ANNUAL, and OTHER leave types.</li>
          <li>Validates date ranges to prevent overlapping leave applications.</li>
          <li>Approving a leave request automatically updates attendance entries across the approved dates.</li>
        </ul>
        <h2>Attendance Reports &amp; Analytics</h2>
        <p>Dashboard KPIs and multi-format exports built for operational review.</p>
        <ul>
          <li>Filter statements by start/end date, department, employee, and attendance status.</li>
          <li>Export department-grouped Excel (.xlsx), CSV, JSON, and printable HTML statements.</li>
          <li>HTML exports escape user data and CSV exports neutralize spreadsheet formula prefixes.</li>
        </ul>
        <h2>Shift Rules &amp; Holiday Calendars</h2>
        <p>Configurable organization policies without modifying application code.</p>
        <ul>
          <li>Configure shift start/end times, break duration, full-day and half-day hour thresholds.</li>
          <li>Define overtime thresholds, grace periods, and standard weekly off days.</li>
          <li>Manage company holidays reflected automatically in attendance reporting.</li>
        </ul>
        <h2>Offline Queue &amp; Conflict Review</h2>
        <p>Designed for intermittent connectivity with explicit conflict handling.</p>
        <ul>
          <li>Queues offline client operations locally using IndexedDB.</li>
          <li>Tracks registered client devices and sync operation idempotency.</li>
          <li>Surfaces sync conflicts for explicit manual review rather than silent overwrites.</li>
        </ul>
        <h2>Security, Auth &amp; Audit Trail</h2>
        <p>Defense-in-depth protections enforced on the backend API.</p>
        <ul>
          <li>Argon2id password hashing, JWT authentication, account lockout, and auth rate limiting.</li>
          <li>Role-based access separation between administrators and managers.</li>
          <li>Append-only audit trail recording logins, updates, corrections, and system changes.</li>
        </ul>
        <h2>Database Backups &amp; Recovery</h2>
        <p>Built-in administrative snapshot and recovery workflows.</p>
        <ul>
          <li>Create downloadable database backups directly from the admin console.</li>
          <li>Automatically captures a safety snapshot before restoring a previous backup.</li>
          <li>Compatible with PostgreSQL, MySQL, and SQLite deployments via SQLAlchemy.</li>
        </ul>
        <p><a href="/login">Sign In to ShiftHorizon AMS</a></p>
      </main>`,
  },
  {
    routePath: '/about',
    outFile: path.join('about', 'index.html'),
    title: 'About ShiftHorizon — Attendance Management System',
    description:
      'Learn about ShiftHorizon AMS, our employee attendance software and attendance management system built for secure, auditable workforce tracking.',
    canonical: `${SITE_URL}/about`,
    body: `
      <header style="border-bottom:1px solid #e2e8f0;padding:16px 24px;font-family:system-ui,sans-serif;">
        <nav aria-label="Primary navigation" style="max-width:960px;margin:0 auto;display:flex;gap:24px;align-items:center;">
          <a href="/" style="font-weight:700;color:#0f172a;text-decoration:none;">ShiftHorizon AMS</a>
          <a href="/features" style="color:#475569;text-decoration:none;">Features</a>
          <a href="/about" style="color:#2563eb;font-weight:600;text-decoration:none;">About</a>
          <a href="/login" style="margin-left:auto;color:#2563eb;font-weight:600;text-decoration:none;">Sign In</a>
        </nav>
      </header>
      <main style="max-width:960px;margin:48px auto;padding:0 24px;font-family:system-ui,sans-serif;color:#0f172a;">
        <nav aria-label="Breadcrumb" style="font-size:14px;color:#64748b;margin-bottom:16px;">
          <a href="/" style="color:#64748b;">Home</a> / <span>About</span>
        </nav>
        <h1>About ShiftHorizon AMS</h1>
        <p style="font-size:18px;color:#475569;line-height:1.6;">
          ShiftHorizon AMS by ShiftHorizon is a smart workforce management and employee attendance web application designed to replace manual tracking sheets with a structured, auditable, and role-protected system.
        </p>
        <h2>Application Architecture</h2>
        <p>ShiftHorizon AMS combines a responsive React, Vite, and Tailwind CSS frontend with a Python FastAPI backend and SQLAlchemy relational database layer. This separation keeps business rules, calculations, authentication, and data validation strictly on the server while delivering a fast interface for managers and administrators.</p>
        <h2>Privacy &amp; Access Separation</h2>
        <p>Only public product information pages are exposed to search engines. Employee profiles, attendance sheets, leave applications, audit logs, backups, and exported reports are strictly private, require authenticated backend access, and carry noindex directives.</p>
        <p><a href="/features">Explore Features</a> &middot; <a href="/login">Sign In to ShiftHorizon AMS</a></p>
      </main>`,
  },
];

const templatePath = path.join(DIST_DIR, 'index.html');
const template = fs.readFileSync(templatePath, 'utf-8');

for (const route of routes) {
  let html = template;
  html = html.replace(/<title>.*?<\/title>/s, `<title>${route.title}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/s,
    `<meta name="description" content="${route.description}" />`
  );
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/s,
    `<link rel="canonical" href="${route.canonical}" />`
  );
  html = html.replace(
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/>/s,
    `<meta property="og:site_name" content="${SITE_NAME}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/s,
    `<meta property="og:title" content="${route.title}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/s,
    `<meta property="og:description" content="${route.description}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/s,
    `<meta property="og:url" content="${route.canonical}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/>/s,
    `<meta name="twitter:url" content="${route.canonical}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/s,
    `<meta name="twitter:title" content="${route.title}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/s,
    `<meta name="twitter:description" content="${route.description}" />`
  );
  html = html.replace('<!--PRERENDER_CONTENT-->', route.body.trim());

  const target = path.join(DIST_DIR, route.outFile);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html, 'utf-8');
  console.log(`Prerendered ${route.routePath} -> dist/${route.outFile}`);
}
