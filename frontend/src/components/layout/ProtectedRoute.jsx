import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Loader2, WifiOff, RefreshCw } from 'lucide-react';
import { Button } from '../common/Button';

export const ProtectedRoute = ({
  children,
  requireAdmin = false,
  requireManager = false,
  allowedRoles = null,
}) => {
  const {
    isAuthenticated,
    loading,
    sessionUnavailable,
    retrySession,
    user,
    isAdmin,
    isManager,
    isEmployee,
  } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" aria-label="Authenticating session" />
          <p className="text-xs text-slate-500 font-medium">Restoring session...</p>
        </div>
      </div>
    );
  }

  // Do NOT bounce the user to /login when the backend is waking up or temporarily unreachable
  if (!isAuthenticated && sessionUnavailable) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-center mx-auto mb-4">
            <WifiOff className="w-6 h-6 text-amber-600 dark:text-amber-400" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Server Temporarily Unreachable
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            We couldn&apos;t reach the ShiftHorizon server to verify your session. Your login has not been cleared. Please try again in a moment.
          </p>
          <div className="flex items-center justify-center gap-3 mt-6">
            <Button variant="primary" size="md" icon={RefreshCw} onClick={retrySession}>
              Retry
            </Button>
            <Link to="/login">
              <Button variant="outline" size="md">
                Sign In
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const fallbackPath = isEmployee ? '/my-attendance' : '/dashboard';

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={fallbackPath} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to={fallbackPath} replace />;
  }

  if (requireManager && !isManager) {
    return <Navigate to={fallbackPath} replace />;
  }

  return children;
};
