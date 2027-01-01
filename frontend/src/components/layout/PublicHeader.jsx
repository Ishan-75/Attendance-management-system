import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export const PublicHeader = () => {
  const { isDark, toggleTheme } = useTheme();
  const { pathname } = useLocation();

  const navLinkClass = (target) =>
    pathname === target
      ? 'text-blue-600 dark:text-blue-400 font-semibold'
      : 'hover:text-blue-600 dark:hover:text-blue-400 transition-colors';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3">
          <img
            src="/favicon.png"
            alt="ShiftHorizon AMS logo"
            width="36"
            height="36"
            decoding="async"
            className="w-9 h-9 rounded-xl bg-bao-background p-1 object-contain border border-bao-border/60 shadow-sm"
          />
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white">
              ShiftHorizon AMS
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Smart Workforce Management
            </span>
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <Link to="/" className={navLinkClass('/')}>
            Home
          </Link>
          <Link to="/features" className={navLinkClass('/features')}>
            Features
          </Link>
          <Link to="/about" className={navLinkClass('/about')}>
            About
          </Link>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={(e) => toggleTheme(e)}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors active:scale-90"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400 transition-transform duration-300 rotate-0" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 transition-transform duration-300 rotate-0" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 text-white hover:bg-blue-700 shadow-sm shadow-blue-500/20 transition-colors"
          >
            Sign In
            <ArrowRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
};
