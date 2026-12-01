import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';

function AuthLoadingScreen() {
  return (
    <div className="flex min-h-[100svh] flex-col items-center justify-center bg-[#0B0B0D] px-6 text-white">
      <div className="wordmark text-lg text-white">GARAGE</div>
      <div className="mt-5 h-1 w-28 overflow-hidden rounded-full bg-[#262629]">
        <div className="h-full w-1/2 animate-pulse rounded-full bg-[#E63946]" />
      </div>
    </div>
  );
}

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  return <>{children}</>;
}

export function GuestRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
