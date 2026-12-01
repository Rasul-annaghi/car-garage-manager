import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { getUserDisplayInitial } from '../utils/garage';

const EASE_CINEMATIC: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function LandingHeader() {
  const { user, loading } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  const handleFeaturesClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById('features');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  return (
    <motion.header
      initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: prefersReducedMotion ? 0 : 0.6,
        delay: prefersReducedMotion ? 0 : 0.2,
        ease: EASE_CINEMATIC,
      }}
      className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-black/40 backdrop-blur-md"
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
        <Link
          to="/"
          className="wordmark shrink-0 whitespace-nowrap text-base text-white transition-opacity hover:opacity-90 sm:text-lg"
        >
          GARAGE
        </Link>

        <nav aria-label="Landing navigation" className="flex items-center gap-4 sm:gap-7">
          {!loading && user ? (
            <>
              <div className="hidden items-center gap-2.5 sm:flex">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? user.email ?? 'User avatar'}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 rounded-full border border-white/15 object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E63946] text-xs font-bold text-white"
                  >
                    {getUserDisplayInitial(user.displayName, user.email)}
                  </span>
                )}
                <span className="max-w-[180px] truncate text-sm text-zinc-300">
                  {user.email ?? user.displayName}
                </span>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#E63946] px-4 py-2 text-xs font-semibold text-white transition-all duration-200 hover:bg-[#D62F3C] hover:shadow-[0_0_24px_rgba(230,57,70,0.4)] sm:px-5 sm:py-2.5 sm:text-sm"
              >
                Open garage
              </Link>
            </>
          ) : (
            <>
              <a
                href="#features"
                onClick={handleFeaturesClick}
                className="shrink-0 whitespace-nowrap text-sm font-medium text-zinc-300 transition-colors hover:text-white"
              >
                Features
              </a>
              <Link
                to="/signup"
                className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#E63946] px-4 py-2 text-xs font-semibold text-white transition-all duration-200 hover:bg-[#D62F3C] hover:shadow-[0_0_24px_rgba(230,57,70,0.4)] sm:px-5 sm:py-2.5 sm:text-sm"
              >
                Start your garage
              </Link>
            </>
          )}
        </nav>
      </div>
    </motion.header>
  );
}
