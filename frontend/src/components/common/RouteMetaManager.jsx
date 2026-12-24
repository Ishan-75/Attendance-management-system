import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const SITE_URL = 'https://attendance-management-system-psi-nine.vercel.app';
const DEFAULT_TITLE = 'Employee Attendance Management System';
const DEFAULT_DESCRIPTION =
  'Manage employee attendance, daily check-ins, working hours, leave records and attendance reports with an efficient employee attendance management system.';

const ROUTE_META = {
  '/': {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    robots: 'index, follow',
    canonical: `${SITE_URL}/`,
  },
  '/login': {
    title: 'Sign In | WorkforceHub Attendance',
    description: 'Sign in to access the WorkforceHub Employee Attendance Management System workspace.',
    robots: 'noindex, nofollow',
  },
  '/forgot-password': {
    title: 'Forgot Password | WorkforceHub Attendance',
    description: 'Request a password reset link for your WorkforceHub account.',
    robots: 'noindex, nofollow',
  },
  '/reset-password': {
    title: 'Reset Password | WorkforceHub Attendance',
    description: 'Set a new password for your WorkforceHub account.',
    robots: 'noindex, nofollow',
  },
  '/verify-email': {
    title: 'Verify Email | WorkforceHub Attendance',
    description: 'Verify your email address for your WorkforceHub account.',
    robots: 'noindex, nofollow',
  },
  '/dashboard': {
    title: 'Dashboard | WorkforceHub Attendance',
    description: 'Authenticated workforce attendance overview and operational metrics.',
    robots: 'noindex, nofollow',
  },
  '/attendance': {
    title: 'Attendance Sheet | WorkforceHub Attendance',
    description: 'Daily employee attendance marking and shift tracking workspace.',
    robots: 'noindex, nofollow',
  },
  '/employees': {
    title: 'Employees | WorkforceHub Attendance',
    description: 'Authenticated employee directory and lifecycle management.',
    robots: 'noindex, nofollow',
  },
  '/leaves': {
    title: 'Leave Requests | WorkforceHub Attendance',
    description: 'Manage and review employee leave applications.',
    robots: 'noindex, nofollow',
  },
  '/departments': {
    title: 'Departments | WorkforceHub Attendance',
    description: 'Manage organizational departments and assignments.',
    robots: 'noindex, nofollow',
  },
  '/holidays': {
    title: 'Company Holidays | WorkforceHub Attendance',
    description: 'Configure scheduled company holidays.',
    robots: 'noindex, nofollow',
  },
  '/reports': {
    title: 'Reports & Export | WorkforceHub Attendance',
    description: 'Generate and export authenticated attendance reports.',
    robots: 'noindex, nofollow',
  },
  '/sync-conflicts': {
    title: 'Sync Conflicts | WorkforceHub Attendance',
    description: 'Review and resolve offline synchronization conflicts.',
    robots: 'noindex, nofollow',
  },
  '/devices': {
    title: 'Registered Devices | WorkforceHub Attendance',
    description: 'Administrative view of registered client devices.',
    robots: 'noindex, nofollow',
  },
  '/users': {
    title: 'User Accounts | WorkforceHub Attendance',
    description: 'Administrative user account and role management.',
    robots: 'noindex, nofollow',
  },
  '/audit-logs': {
    title: 'Audit Logs | WorkforceHub Attendance',
    description: 'Administrative security and activity audit trail.',
    robots: 'noindex, nofollow',
  },
  '/backup-restore': {
    title: 'Backup & Restore | WorkforceHub Attendance',
    description: 'Administrative database backup and recovery console.',
    robots: 'noindex, nofollow',
  },
  '/settings': {
    title: 'System Settings | WorkforceHub Attendance',
    description: 'Administrative shift policies and system configuration.',
    robots: 'noindex, nofollow',
  },
};

function setMetaTag(name, content) {
  let tag = document.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('name', name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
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
        title: 'Employee Profile | WorkforceHub Attendance',
        description: 'Authenticated employee profile and monthly attendance calendar.',
        robots: 'noindex, nofollow',
      };
    }

    if (!meta) {
      meta = {
        title: 'Page Not Found | WorkforceHub Attendance',
        description: DEFAULT_DESCRIPTION,
        robots: 'noindex, nofollow',
      };
    }

    document.title = meta.title;
    setMetaTag('description', meta.description);
    setMetaTag('robots', meta.robots);
    setCanonical(meta.canonical || null);
  }, [pathname]);

  return null;
};
