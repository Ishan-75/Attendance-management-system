/**
 * Zero-dependency post-build static prerenderer for ShiftHorizon public routes.
 * Generates unique static HTML files with route-specific SEO metadata, canonical URLs,
 * Open Graph / Twitter tags and semantic fallback HTML inside <div id="root">
 * so crawlers receive complete HTML without executing JavaScript.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const SITE_URL = 'https://shifthorizon.vercel.app';
const SITE_NAME = 'ShiftHorizon';

// Keep this text the same as frontend/src/pages/Features.jsx
const features = [
  ['Daily Employee Attendance Tracking', 'Mark attendance for one employee or the whole team, without duplicate entries for a date.', [
    'Tracks present, absent, leave, half day, week off, holiday and work from home.',
    'Calculates working hours, overtime, late arrivals and early departures.',
    'Records a reason for every attendance correction.']],
  ['Employee &amp; Department Management', 'One central directory for current and past staff, organised by department.', [
    'Gives each employee a sequential code, such as EMP-0001.',
    'Tracks active, inactive, on notice, resigned and terminated employees.',
    'Shows a monthly attendance calendar for each employee.']],
  ['Employee Leave Management', 'Leave requests and approvals connected directly to attendance records.', [
    'Supports casual, sick, emergency, annual and other leave types.',
    'Prevents overlapping leave applications.',
    'Updates attendance automatically when a leave request is approved.']],
  ['Attendance Reports &amp; Analytics', 'Dashboard figures and attendance reports you can export.', [
    'Filter by date range, department, employee and attendance status.',
    'Export to Excel (.xlsx), CSV, JSON and printable HTML.',
    'Protects exported files against unsafe spreadsheet formulas and HTML.']],
  ['Shift Rules &amp; Holiday Calendar', 'Set your organisation’s working rules without changing any code.', [
    'Configure shift times, breaks, full-day and half-day hours.',
    'Define overtime thresholds, grace periods and weekly off days.',
    'Manage company holidays that appear in attendance reports.']],
  ['Offline Attendance Sync', 'Keeps working through an unreliable internet connection.', [
    'Queues changes made offline in the browser.',
    'Keeps track of registered devices and synced operations.',
    'Flags sync conflicts for manual review.']],
  ['Role-Based Access &amp; Audit Trail', 'Security rules enforced on the server.', [
    'Protects accounts with Argon2id password hashing, lockout and rate limiting.',
    'Separates access for administrators, managers and employees.',
    'Logs sign-ins, updates, corrections and system changes.']],
  ['Database Backup &amp; Recovery', 'Built-in backup and restore tools for administrators.', [
    'Create and download database backups from the admin console.',
    'Takes a safety snapshot before restoring an earlier backup.',
    'Works with PostgreSQL, MySQL and SQLite.']],
];

const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

// Shared header and breadcrumb for the inner pages
const innerPage = (name, current, content) => {
  const link = (href, label) =>
    `<a href="${href}" style="color:${href === current ? '#2563eb;font-weight:600' : '#475569'};text-decoration:none;">${label}</a>`;
  return `
      <header style="border-bottom:1px solid #e2e8f0;padding:16px 24px;font-family:system-ui,sans-serif;">
        <nav aria-label="Primary navigation" style="max-width:960px;margin:0 auto;display:flex;gap:24px;align-items:center;">
          <a href="/" style="font-weight:700;color:#0f172a;text-decoration:none;">ShiftHorizon</a>
          ${link('/features', 'Features')}
          ${link('/about', 'About')}
          <a href="/login" style="margin-left:auto;color:#2563eb;font-weight:600;text-decoration:none;">Sign In</a>
        </nav>
      </header>
      <main style="max-width:960px;margin:48px auto;padding:0 24px;font-family:system-ui,sans-serif;color:#0f172a;">
        <nav aria-label="Breadcrumb" style="font-size:14px;color:#64748b;margin-bottom:16px;">
          <a href="/" style="color:#64748b;">Home</a> / <span>${name}</span>
        </nav>
        ${content}
      </main>`;
};

const routes = [
  {
    routePath: '/',
    outFile: 'index.html',
    title: 'ShiftHorizon — Employee Attendance Management System',
    description:
      'ShiftHorizon is an employee attendance software and attendance management system for tracking daily check-ins, working hours, overtime, leave requests, and reports.',
    canonical: `${SITE_URL}/`,
    body: `
      <header style="border-bottom:1px solid #C3BDB9;padding:16px 24px;font-family:system-ui,sans-serif;background:#FEFEFE;">
        <nav aria-label="Primary navigation" style="max-width:960px;margin:0 auto;display:flex;gap:24px;align-items:center;">
          <a href="/" style="font-weight:700;color:#20201F;text-decoration:none;">ShiftHorizon</a>
          <a href="/features" style="color:#5D5B5A;text-decoration:none;">Features</a>
          <a href="/about" style="color:#5D5B5A;text-decoration:none;">About</a>
          <a href="/login" style="margin-left:auto;color:#DA7A47;font-weight:600;text-decoration:none;">Sign In</a>
        </nav>
      </header>
      <main style="max-width:960px;margin:48px auto;padding:0 24px;font-family:system-ui,sans-serif;color:#20201F;">
        <p style="font-size:14px;font-weight:600;color:#DA7A47;margin-bottom:8px;">ShiftHorizon &middot; Smart Workforce Management</p>
        <h1>ShiftHorizon — Smart Workforce Management</h1>
        <p style="font-size:18px;color:#475569;line-height:1.6;">
          Manage employee attendance, daily check-ins, working hours, overtime, leave records, and department-wise attendance reports with ShiftHorizon — built for administrators, managers and employees.
        </p>
        <p>
          <a href="/login">Open ShiftHorizon</a> &middot;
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
        <h2>How ShiftHorizon Works</h2>
        <ol>
          <li><strong>Configure Shifts &amp; Departments:</strong> Set up departments, employees, shift start and end times, break durations, grace periods, weekly offs, and company holidays.</li>
          <li><strong>Track Daily Attendance &amp; Leave:</strong> Mark daily check-ins and check-outs, apply audited corrections when needed, and approve leave requests synced to employee calendars.</li>
          <li><strong>Analyze &amp; Export Reports:</strong> Review live dashboard metrics and export department-grouped attendance statements in Excel, CSV, JSON, or printable HTML.</li>
        </ol>
        <h2>Security &amp; Accountability Built In</h2>
        <ul>
          <li><strong>Role-Based Access Control:</strong> Backend-enforced authentication and role checks give administrators, managers and employees their own level of access.</li>
          <li><strong>Audit Logs:</strong> Sign-ins, attendance corrections, leave decisions, and configuration changes are recorded with timestamps and details.</li>
          <li><strong>Backup &amp; Recovery Tools:</strong> Administrators can generate database snapshots, download backups, and capture safety snapshots prior to restoring.</li>
        </ul>
        <p>
          <a href="/features">Explore module details</a> &middot;
          <a href="/about">About ShiftHorizon</a> &middot;
          <a href="/login">Sign in to ShiftHorizon</a>
        </p>
      </main>`,
  },
  {
    routePath: '/features',
    outFile: path.join('features', 'index.html'),
    title: 'Attendance Management System Features | ShiftHorizon',
    description:
      'Explore ShiftHorizon features: employee attendance tracking, leave approval, working hours, Excel and CSV reports, and role-based access.',
    canonical: `${SITE_URL}/features`,
    body: innerPage('Features', '/features', `
        <h1>Attendance Management System Features</h1>
        <p style="font-size:18px;color:#475569;line-height:1.6;">ShiftHorizon is employee attendance software for tracking daily attendance, managing leave, calculating working hours and exporting reports, with role-based access for every user.</p>
        ${features.map(([h, summary, bullets]) => `<h2>${h}</h2><p>${summary}</p>${list(bullets)}`).join('\n        ')}
        <p><a href="/login">Sign In to ShiftHorizon</a></p>`),
  },
  {
    routePath: '/about',
    outFile: path.join('about', 'index.html'),
    title: 'About ShiftHorizon | Attendance Management System',
    description:
      'ShiftHorizon is employee attendance software to track attendance, leave and working hours, with Excel and CSV reports.',
    canonical: `${SITE_URL}/about`,
    body: innerPage('About', '/about', `
        <h1>About ShiftHorizon Attendance Management System</h1>
        <p style="font-size:18px;color:#475569;line-height:1.6;">ShiftHorizon is web-based employee attendance software that replaces manual registers and spreadsheets. Teams can track daily attendance, manage leave requests, follow working hours and export reports from one secure, role-based system.</p>
        <h2>Employee Attendance and Leave Tracking</h2>
        ${list([
          'Mark daily attendance one by one or for the whole team.',
          'Review and approve employee leave requests.',
          'Let employees view their own attendance and request leave.',
          'Export attendance reports to Excel and CSV.',
        ])}
        <h2>How ShiftHorizon Is Built</h2>
        <p>ShiftHorizon combines a responsive React, Vite, and Tailwind CSS frontend with a Python FastAPI backend and SQLAlchemy relational database layer. Business rules, calculations, authentication and data validation stay on the server, while the interface stays fast for administrators, managers and employees.</p>
        <h2>Privacy and Role-Based Access</h2>
        <p>Only public product information pages are exposed to search engines. Employee profiles, attendance sheets, leave applications, audit logs, backups, and exported reports are private, require authenticated backend access, and carry noindex directives.</p>
        <p><a href="/features">Explore attendance features</a> &middot; <a href="/login">Sign In to ShiftHorizon</a></p>`),
  },
];

const template = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');

// Replace one tag in the template with the route's value
const setAttr = (html, tag, attr, value) =>
  html.replace(new RegExp(`(<${tag}\\s+${attr}=")[^"]*("\\s*/>)`, 's'), (_, a, b) => a + value + b);

for (const route of routes) {
  let html = template.replace(/<title>.*?<\/title>/s, () => `<title>${route.title}</title>`);
  const tags = [
    ['meta', 'name="description" content', route.description],
    ['link', 'rel="canonical" href', route.canonical],
    ['meta', 'property="og:site_name" content', SITE_NAME],
    ['meta', 'property="og:title" content', route.title],
    ['meta', 'property="og:description" content', route.description],
    ['meta', 'property="og:url" content', route.canonical],
    ['meta', 'name="twitter:url" content', route.canonical],
    ['meta', 'name="twitter:title" content', route.title],
    ['meta', 'name="twitter:description" content', route.description],
  ];
  for (const [tag, attr, value] of tags) {
    html = setAttr(html, tag, attr.replace(' ', '\\s+'), value);
  }
  html = html.replace('<!--PRERENDER_CONTENT-->', () => route.body.trim());

  const target = path.join(DIST_DIR, route.outFile);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html, 'utf-8');
  console.log(`Prerendered ${route.routePath} -> dist/${route.outFile}`);
}