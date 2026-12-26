import React from 'react';
import { Link } from 'react-router-dom';

export const PublicFooter = () => {
  return (
    <footer className="border-t border-slate-200/80 dark:border-slate-800 py-8 bg-slate-50 dark:bg-slate-950">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
        <p>© {new Date().getFullYear()} ShiftHorizon — Employee Attendance Management System</p>
        <nav aria-label="Footer navigation" className="flex items-center gap-6">
          <Link to="/" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Home
          </Link>
          <Link to="/features" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            Features
          </Link>
          <Link to="/about" className="hover:text-slate-900 dark:hover:text-white transition-colors">
            About
          </Link>
          <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400">
            Sign In
          </Link>
        </nav>
      </div>
    </footer>
  );
};
