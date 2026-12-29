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
const SITE_URL = 'https://attendance-management-system-psi-nine.vercel.app';
const SITE_NAME = 'ShiftHorizon AMS';

const routes = [
  {
    routePath: '/',
    outFile: 'index.html',
    title: 'ShiftHorizon AMS — Smart Workforce Management',
    description:
      'ShiftHorizon AMS by ShiftHorizon delivers smart workforce management: employee attendance tracking, daily check-ins, working hours, overtime, leave requests, and attendance reports.',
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
        <h2>Core Modules</h2>
        <ul>
          <li><strong>Daily &amp; Bulk Attendance Tracking:</strong> Record presence, absences, half-days, work-from-home, holidays, and weekly offs with duplicate-date prevention.</li>
          <li><strong>Working Hours, Overtime &amp; Late Tracking:</strong> Calculate total hours worked, overtime hours, and late arrivals from configured shift rules.</li>
          <li><strong>Leave Management &amp; Calendar Sync:</strong> Review and approve leave requests with automatic attendance sheet synchronization.</li>
          <li><strong>Department Reports &amp; Analytics:</strong> Export statements in Excel (.xlsx), CSV, JSON, or printable HTML formats.</li>
          <li><strong>Employee &amp; Department Directory:</strong> Maintain sequential employee codes, departments, lifecycle statuses, and monthly calendars.</li>
          <li><strong>Offline Queue &amp; Conflict Resolution:</strong> Queue updates offline and resolve sync conflicts explicitly.</li>
        </ul>
        <p>
          <a href="/features">Explore all ShiftHorizon AMS features</a> &middot;
          <a href="/about">About ShiftHorizon AMS</a> &middot;
          <a href="/login">Sign in to ShiftHorizon AMS</a>
        </p>
      </main>`,
  },
  {
    routePath: '/features',
    outFile: path.join('features', 'index.html'),
    title: 'Features & Modules | ShiftHorizon AMS',
    description:
      'Explore ShiftHorizon AMS modules for daily attendance tracking, working hours and overtime calculations, leave sync, reports, audit logs, and backups.',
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
          Detailed overview of the attendance, leave, workforce directory, reporting, offline sync, security, and backup capabilities available in ShiftHorizon AMS.
        </p>
        <h2>Attendance Management Engine</h2>
        <p>Single and bulk daily marking for PRESENT, ABSENT, LEAVE, HALF_DAY, WEEK_OFF, HOLIDAY, and WORK_FROM_HOME statuses with audited corrections.</p>
        <h2>Employee &amp; Department Management</h2>
        <p>Centralized records with sequential employee codes, lifecycle statuses, department assignments, and monthly attendance calendars.</p>
        <h2>Leave Management &amp; Automatic Sync</h2>
        <p>Casual, sick, emergency, annual, and other leave requests with overlap prevention and automatic attendance synchronization upon approval.</p>
        <h2>Attendance Reports &amp; Analytics</h2>
        <p>Dashboard summaries and multi-format exports in Excel (.xlsx), CSV, JSON, and printable HTML.</p>
        <h2>Security, Auth &amp; Audit Trail</h2>
        <p>Argon2id password hashing, JWT authentication, rate limiting, role-based access control, and append-only audit logs.</p>
        <h2>Database Backups &amp; Recovery</h2>
        <p>Downloadable database snapshots with automatic safety snapshots taken prior to restoration.</p>
        <p><a href="/login">Sign in to ShiftHorizon AMS</a></p>
      </main>`,
  },
  {
    routePath: '/about',
    outFile: path.join('about', 'index.html'),
    title: 'About ShiftHorizon AMS | ShiftHorizon',
    description:
      'Learn about ShiftHorizon AMS, the smart workforce management platform by ShiftHorizon, its architecture, and how employee data stays protected.',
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
        <p>Built with React, Vite, and Tailwind CSS on the frontend and Python FastAPI with SQLAlchemy on the backend.</p>
        <h2>Privacy &amp; Access Separation</h2>
        <p>Only public product pages are indexable. Employee profiles, attendance sheets, leave records, audit logs, backups, and reports require backend authentication and send noindex directives.</p>
        <p><a href="/features">Explore Features</a> &middot; <a href="/login">Sign in to ShiftHorizon AMS</a></p>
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
