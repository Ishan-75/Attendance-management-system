import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ShieldCheck, Layers, ArrowRight, CalendarCheck } from 'lucide-react';
import { PublicHeader } from '../components/layout/PublicHeader';
import { PublicFooter } from '../components/layout/PublicFooter';

const SITE_URL = 'https://shifthorizon.vercel.app';

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
    { '@type': 'ListItem', position: 2, name: 'About', item: `${SITE_URL}/about` },
  ],
};

export const About = () => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <PublicHeader />

      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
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
                About
              </li>
            </ol>
          </nav>

          <header className="mb-10">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              About ShiftHorizon Attendance Management System
            </h1>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              ShiftHorizon is web-based employee attendance software that replaces manual registers and spreadsheets. Teams can track daily attendance, manage leave requests, follow working hours and export reports from one secure, role-based system.
            </p>
          </header>

          <div className="space-y-8">
            <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center">
                  <CalendarCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Employee Attendance and Leave Tracking
                </h2>
              </div>
              <ul className="list-disc pl-5 space-y-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                <li>Mark daily attendance one by one or for the whole team.</li>
                <li>Review and approve employee leave requests.</li>
                <li>Let employees view their own attendance and request leave.</li>
                <li>Export attendance reports to Excel and CSV.</li>
              </ul>
            </section>

            <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-xl bg-blue-600/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 flex items-center justify-center">
                  <Layers className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  How ShiftHorizon Is Built
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                ShiftHorizon combines a responsive React, Vite, and Tailwind CSS frontend with a Python FastAPI backend and SQLAlchemy relational database layer. Business rules, calculations, authentication and data validation stay on the server, while the interface stays fast for administrators, managers and employees.
              </p>
            </section>

            <section className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-xl bg-emerald-600/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Privacy and Role-Based Access
                </h2>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Only public product information pages are exposed to search engines. Employee profiles, attendance sheets, leave applications, audit logs, backups, and exported reports are private, require authenticated backend access, and carry noindex directives.
              </p>
            </section>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/features"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Explore attendance features
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                Sign In to ShiftHorizon
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};