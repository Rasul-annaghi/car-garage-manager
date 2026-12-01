import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { FirebaseSetupBanner } from '../components/FirebaseSetupBanner';
import { mapAuthErrorMessage } from '../utils/garage';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function SignupPage() {
  const { signUpWithEmail, signInWithGoogle, isConfigured, redirectError, clearRedirectError } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  useEffect(() => {
    if (redirectError) {
      setError(redirectError);
      clearRedirectError();
    }
  }, [redirectError, clearRedirectError]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await signUpWithEmail(email, password);
      showToast('Your garage account is ready.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError(null);
    setGoogleSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100svh] flex-col bg-[#0B0B0D] text-white">
      {!isConfigured && <FirebaseSetupBanner />}

      <header className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between px-5 sm:px-8">
        <Link to="/" className="wordmark text-base text-white sm:text-lg">
          GARAGE
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8A8A8A] transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to home</span>
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[440px] rounded-2xl border border-[#262629] bg-[#161618] p-7 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#E63946]">
            GET STARTED
          </p>
          <h1 className="headline-tight mt-2.5 text-3xl font-extrabold text-white">
            Start your garage
          </h1>
          <p className="mt-2 text-sm text-[#8A8A8A]">
            Create a private account to track every vehicle you own, shortlist, or dream about.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 flex items-start gap-2.5 rounded-xl border border-[#E63946]/35 bg-[#E63946]/10 px-4 py-3 text-sm text-[#ff9aa2]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E63946]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignUp}
            disabled={!isConfigured || submitting || googleSubmitting}
            className="mt-6 flex w-full items-center justify-center gap-3 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {googleSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <GoogleIcon />
            )}
            <span>{googleSubmitting ? 'Connecting to Google…' : 'Continue with Google'}</span>
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#262629]" />
            <span className="text-xs font-medium text-[#8A8A8A]">or create with email</span>
            <div className="h-px flex-1 bg-[#262629]" />
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="signup-email" className="block text-xs font-semibold text-zinc-300">
                Email address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 block w-full rounded-xl border border-[#262629] bg-[#0B0B0D] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:border-[#E63946] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-xs font-semibold text-zinc-300"
              >
                Password
              </label>
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="mt-1.5 block w-full rounded-xl border border-[#262629] bg-[#0B0B0D] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:border-[#E63946] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="signup-confirm-password"
                className="block text-xs font-semibold text-zinc-300"
              >
                Confirm password
              </label>
              <input
                id="signup-confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="mt-1.5 block w-full rounded-xl border border-[#262629] bg-[#0B0B0D] px-4 py-3 text-sm text-white placeholder-[#5A5A60] transition-colors focus:border-[#E63946] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={!isConfigured || submitting || googleSubmitting}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#E63946] px-6 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#D62F3C] hover:shadow-[0_0_24px_rgba(230,57,70,0.4)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{submitting ? 'Creating account…' : 'Create account'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#8A8A8A]">
            Already have a garage?{' '}
            <Link
              to="/login"
              className="font-semibold text-white transition-colors hover:text-[#E63946]"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
