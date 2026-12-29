import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { SyncProvider } from './context/SyncContext';

// Layouts & Route guards
import { MainLayout } from './components/layout/MainLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { RouteMetaManager } from './components/common/RouteMetaManager';
import ClickSpark from './components/common/ClickSpark';

// Public Landing Page (eagerly loaded for fast LCP on /)
import { Landing } from './pages/Landing';

// Lazy-loaded pages (named exports wrapped for React.lazy)
const lazyNamed = (importer, exportName) =>
  lazy(() => importer().then((mod) => ({ default: mod[exportName] })));

const Features = lazyNamed(() => import('./pages/Features'), 'Features');
const About = lazyNamed(() => import('./pages/About'), 'About');
const Login = lazyNamed(() => import('./pages/Login'), 'Login');
const ForgotPassword = lazyNamed(() => import('./pages/ForgotPassword'), 'ForgotPassword');
const ResetPassword = lazyNamed(() => import('./pages/ResetPassword'), 'ResetPassword');
const VerifyEmail = lazyNamed(() => import('./pages/VerifyEmail'), 'VerifyEmail');
const Dashboard = lazyNamed(() => import('./pages/Dashboard'), 'Dashboard');
const Attendance = lazyNamed(() => import('./pages/Attendance'), 'Attendance');
const Employees = lazyNamed(() => import('./pages/Employees'), 'Employees');
const EmployeeDetail = lazyNamed(() => import('./pages/EmployeeDetail'), 'EmployeeDetail');
const Leaves = lazyNamed(() => import('./pages/Leaves'), 'Leaves');
const Departments = lazyNamed(() => import('./pages/Departments'), 'Departments');
const Holidays = lazyNamed(() => import('./pages/Holidays'), 'Holidays');
const Reports = lazyNamed(() => import('./pages/Reports'), 'Reports');
const AuditLogs = lazyNamed(() => import('./pages/AuditLogs'), 'AuditLogs');
const BackupRestore = lazyNamed(() => import('./pages/BackupRestore'), 'BackupRestore');
const Settings = lazyNamed(() => import('./pages/Settings'), 'Settings');
const UsersPage = lazyNamed(() => import('./pages/Users'), 'UsersPage');
const SyncConflicts = lazyNamed(() => import('./pages/SyncConflicts'), 'SyncConflicts');
const RegisteredDevices = lazyNamed(() => import('./pages/RegisteredDevices'), 'RegisteredDevices');
const MyAttendance = lazyNamed(() => import('./pages/MyAttendance'), 'MyAttendance');
const MyLeaves = lazyNamed(() => import('./pages/MyLeaves'), 'MyLeaves');
const ChangePassword = lazyNamed(() => import('./pages/ChangePassword'), 'ChangePassword');
const NotFound = lazyNamed(() => import('./pages/NotFound'), 'NotFound');

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
    <Loader2 className="w-7 h-7 text-blue-600 animate-spin" aria-label="Loading page" />
  </div>
);

/**
 * Renders the public landing page for unauthenticated visitors and search crawlers,
 * and redirects authenticated users straight to their dashboard workspace.
 */
const HomeRoute = () => {
  const { isAuthenticated, loading, isEmployee } = useAuth();
  if (!loading && isAuthenticated) {
    return <Navigate to={isEmployee ? '/my-attendance' : '/dashboard'} replace />;
  }
  return <Landing />;
};

const SparkShell = ({ children }) => {
  const { isDark } = useTheme();
  return (
    <ClickSpark
      sparkColor={isDark ? '#EDE7D4' : '#DA7A47'}
      shape="line"
      sparkCount={8}
      sparkSize={14}
      sparkRadius={30}
      duration={500}
    >
      {children}
    </ClickSpark>
  );
};

export const App = () => {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <SyncProvider>
            <SparkShell>
              <BrowserRouter>
              <RouteMetaManager />
              <Suspense fallback={<RouteFallback />}>
                <Routes>
                  {/* Public Indexable Routes */}
                  <Route path="/" element={<HomeRoute />} />
                  <Route path="/features" element={<Features />} />
                  <Route path="/about" element={<About />} />

                  {/* Authentication Routes (noindex) */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/verify-email" element={<VerifyEmail />} />

                  {/* Protected Application Routes */}
                  <Route
                    element={
                      <ProtectedRoute>
                        <MainLayout />
                      </ProtectedRoute>
                    }
                  >
                    {/* Self-Service & Shared Authenticated Routes (All Roles) */}
                    <Route path="/my-attendance" element={<MyAttendance />} />
                    <Route path="/my-leaves" element={<MyLeaves />} />
                    <Route path="/holidays" element={<Holidays />} />
                    <Route path="/change-password" element={<ChangePassword />} />
                    <Route path="/employee/*" element={<Navigate to="/my-attendance" replace />} />

                    {/* Workforce & Operations Routes (Admin & Manager Only) */}
                    <Route
                      path="/dashboard"
                      element={
                        <ProtectedRoute requireManager>
                          <Dashboard />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/dashboard/*"
                      element={
                        <ProtectedRoute requireManager>
                          <Navigate to="/dashboard" replace />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/manager/*"
                      element={
                        <ProtectedRoute requireManager>
                          <Navigate to="/dashboard" replace />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/attendance"
                      element={
                        <ProtectedRoute requireManager>
                          <Attendance />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/employees"
                      element={
                        <ProtectedRoute requireManager>
                          <Employees />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/employees/:id"
                      element={
                        <ProtectedRoute requireManager>
                          <EmployeeDetail />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/leaves"
                      element={
                        <ProtectedRoute requireManager>
                          <Leaves />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/departments"
                      element={
                        <ProtectedRoute requireManager>
                          <Departments />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/reports"
                      element={
                        <ProtectedRoute requireManager>
                          <Reports />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/sync-conflicts"
                      element={
                        <ProtectedRoute requireManager>
                          <SyncConflicts />
                        </ProtectedRoute>
                      }
                    />

                    {/* Administration Routes (Admin Only) */}
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute requireAdmin>
                          <Navigate to="/dashboard" replace />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin/*"
                      element={
                        <ProtectedRoute requireAdmin>
                          <Navigate to="/dashboard" replace />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/devices"
                      element={
                        <ProtectedRoute requireAdmin>
                          <RegisteredDevices />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/users"
                      element={
                        <ProtectedRoute requireAdmin>
                          <UsersPage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/audit-logs"
                      element={
                        <ProtectedRoute requireAdmin>
                          <AuditLogs />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/backup-restore"
                      element={
                        <ProtectedRoute requireAdmin>
                          <BackupRestore />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/settings"
                      element={
                        <ProtectedRoute requireAdmin>
                          <Settings />
                        </ProtectedRoute>
                      }
                    />
                  </Route>

                  {/* 404 Catch-all (noindex) */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
            </SparkShell>
          </SyncProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
};

export default App;
