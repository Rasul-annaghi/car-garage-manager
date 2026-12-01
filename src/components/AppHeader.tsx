import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getUserDisplayInitial } from '../utils/garage';

export function AppHeader() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);

  const isDashboard = location.pathname === '/dashboard';
  const isAddCar = location.pathname === '/add-car';

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      showToast('Signed out of your garage.', 'info');
      navigate('/login', { replace: true });
    } catch {
      showToast('Unable to sign out right now. Please try again.', 'error');
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#262629] bg-[#0B0B0D]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          to="/dashboard"
          className="wordmark shrink-0 whitespace-nowrap text-base text-white transition-opacity hover:opacity-90 sm:text-lg"
        >
          GARAGE
        </Link>

        <nav aria-label="Workspace navigation" className="flex items-center gap-5 sm:gap-8">
          <Link
            to="/dashboard"
            aria-current={isDashboard ? 'page' : undefined}
            className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors ${
              isDashboard ? 'text-white' : 'text-[#8A8A8A] hover:text-white'
            }`}
          >
            Dashboard
          </Link>
          <Link
            to="/add-car"
            aria-current={isAddCar ? 'page' : undefined}
            className={`shrink-0 whitespace-nowrap text-sm font-medium transition-colors ${
              isAddCar ? 'text-white' : 'text-[#8A8A8A] hover:text-white'
            }`}
          >
            Add Car
          </Link>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {user && (
            <div className="flex items-center gap-2.5">
              <span className="hidden max-w-[180px] truncate text-sm text-[#8A8A8A] md:inline">
                {user.email ?? user.displayName}
              </span>
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName ?? user.email ?? 'Profile'}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full border border-[#262629] object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E63946] text-xs font-bold text-white"
                >
                  {getUserDisplayInitial(user.displayName, user.email)}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleLogout}
            disabled={signingOut}
            aria-label="Log out"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm font-medium text-[#8A8A8A] transition-colors hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <LogOut className="h-4 w-4 sm:hidden" aria-hidden="true" />
            <span className="hidden sm:inline">{signingOut ? 'Signing out…' : 'Log out'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
