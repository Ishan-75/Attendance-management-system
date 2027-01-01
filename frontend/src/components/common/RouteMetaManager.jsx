import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://shifthorizon.vercel.app';
const SITE_NAME = 'ShiftHorizon AMS';
const DEFAULT_TITLE = 'ShiftHorizon AMS — Employee Attendance Management System';
const DEFAULT_DESCRIPTION =
  'ShiftHorizon AMS is an employee attendance software and attendance management system for tracking daily check-ins, working hours, overtime, leave requests, and reports.';

const ROUTE_META = {
  '/': {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    robots: 'index, follow',
    canonical: `${SITE_URL}/`,
  },
  '/features': {
    title: 'Features & Modules | ShiftHorizon Attendance Management System',
    description:
      'Explore ShiftHorizon employee attendance software features: daily attendance tracking, working hours, overtime calculations, leave sync, reports, audit logs, and backups.',
    robots: 'index, follow',
    canonical: `${SITE_URL}/features`,
  },
  '/about': {
    title: 'About ShiftHorizon — Attendance Management System',
    description:
      'Learn about ShiftHorizon AMS, our employee attendance software and attendance management system built for secure, auditable workforce tracking.',
    robots: 'index, follow',
    canonical: `${SITE_URL}/about`,
  },
  '/login': {
    title: 'Sign In | ShiftHorizon AMS',
    description: 'Sign in to access your ShiftHorizon AMS administrative or manager workspace.',
    robots: 'noindex, nofollow',
  },
  '/forgot-password': {
    title: 'Forgot Password | ShiftHorizon AMS',
    description: 'Request a password reset link for your ShiftHorizon AMS account.',
    robots: 'noindex, nofollow',
  },
  '/reset-password': {
    title: 'Reset Password | ShiftHorizon AMS',
    description: 'Set a new password for your ShiftHorizon AMS account.',
    robots: 'noindex, nofollow',
  },
  '/verify-email': {
    title: 'Verify Email | ShiftHorizon AMS',
    description: 'Verify your email address for your ShiftHorizon AMS account.',
    robots: 'noindex, nofollow',
  },
  '/dashboard': {
    title: 'Dashboard | ShiftHorizon AMS',
    description: 'Authenticated workforce attendance overview and operational metrics.',
    robots: 'noindex, nofollow',
  },
  '/attendance': {
    title: 'Attendance Sheet | ShiftHorizon AMS',
    description: 'Daily employee attendance marking and shift tracking workspace.',
    robots: 'noindex, nofollow',
  },
  '/employees': {
    title: 'Employees | ShiftHorizon AMS',
    description: 'Authenticated employee directory and lifecycle management.',
    robots: 'noindex, nofollow',
  },
  '/leaves': {
    title: 'Leave Requests | ShiftHorizon AMS',
    description: 'Manage and review employee leave applications.',
    robots: 'noindex, nofollow',
  },
  '/departments': {
    title: 'Departments | ShiftHorizon AMS',
    description: 'Manage organizational departments and assignments.',
    robots: 'noindex, nofollow',
  },
  '/holidays': {
    title: 'Company Holidays | ShiftHorizon AMS',
    description: 'Configure scheduled company holidays.',
    robots: 'noindex, nofollow',
  },
  '/reports': {
    title: 'Reports & Export | ShiftHorizon AMS',
    description: 'Generate and export authenticated attendance reports.',
    robots: 'noindex, nofollow',
  },
  '/sync-conflicts': {
    title: 'Sync Conflicts | ShiftHorizon AMS',
    description: 'Review and resolve offline synchronization conflicts.',
    robots: 'noindex, nofollow',
  },
  '/devices': {
    title: 'Registered Devices | ShiftHorizon AMS',
    description: 'Administrative view of registered client devices.',
    robots: 'noindex, nofollow',
  },
  '/users': {
    title: 'User Accounts | ShiftHorizon AMS',
    description: 'Administrative user account and role management.',
    robots: 'noindex, nofollow',
  },
  '/audit-logs': {
    title: 'Audit Logs | ShiftHorizon AMS',
    description: 'Administrative security and activity audit trail.',
    robots: 'noindex, nofollow',
  },
  '/backup-restore': {
    title: 'Backup & Restore | ShiftHorizon AMS',
    description: 'Administrative database backup and recovery console.',
    robots: 'noindex, nofollow',
  },
  '/settings': {
    title: 'System Settings | ShiftHorizon AMS',
    description: 'Administrative shift policies and system configuration.',
    robots: 'noindex, nofollow',
  },
  '/my-attendance': {
    title: 'My Attendance | ShiftHorizon AMS',
    description: 'Personal read-only attendance calendar and history.',
    robots: 'noindex, nofollow',
  },
  '/my-leaves': {
    title: 'My Leaves | ShiftHorizon AMS',
    description: 'Personal leave requests and history.',
    robots: 'noindex, nofollow',
  },
  '/change-password': {
    title: 'Change Password | ShiftHorizon AMS',
    description: 'Update your ShiftHorizon AMS account password.',
    robots: 'noindex, nofollow',
  },
};

function setMetaTag(attr, key, content) {
  let tag = document.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function removeMetaTag(attr, key) {
  const tag = document.querySelector(`meta[${attr}="${key}"]`);
  if (tag) tag.remove();
}

function setCanonical(url) {
  let link = document.querySelector('link[rel="canonical"]');
  if (!url) {
    if (link) link.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export const RouteMetaManager = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    let meta = ROUTE_META[pathname];

    if (!meta && pathname.startsWith('/employees/')) {
      meta = {
        title: 'Employee Profile | ShiftHorizon AMS',
        description: 'Authenticated employee profile and monthly attendance calendar.',
        robots: 'noindex, nofollow',
      };
    }

    if (!meta) {
      meta = {
        title: 'Page Not Found | ShiftHorizon AMS',
        description: DEFAULT_DESCRIPTION,
        robots: 'noindex, nofollow',
      };
    }

    document.title = meta.title;
    setMetaTag('name', 'description', meta.description);
    setMetaTag('name', 'robots', meta.robots);
    setMetaTag('property', 'og:title', meta.title);
    setMetaTag('property', 'og:description', meta.description);
    setMetaTag('property', 'og:site_name', SITE_NAME);
    setMetaTag('name', 'twitter:title', meta.title);
    setMetaTag('name', 'twitter:description', meta.description);
    if (meta.canonical) {
      setMetaTag('property', 'og:url', meta.canonical);
      setMetaTag('name', 'twitter:url', meta.canonical);
    } else {
      removeMetaTag('property', 'og:url');
      removeMetaTag('name', 'twitter:url');
    }
    setCanonical(meta.canonical || null);
  }, [pathname]);

  return null;
};
