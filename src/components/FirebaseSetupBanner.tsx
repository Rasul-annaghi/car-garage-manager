import { AlertCircle } from 'lucide-react';

export function FirebaseSetupBanner() {
  return (
    <div
      role="status"
      className="border-b border-[#E63946]/30 bg-[#161618] px-4 py-3 text-sm text-zinc-200"
    >
      <div className="mx-auto flex max-w-[1200px] items-start gap-3 sm:items-center">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E63946] sm:mt-0" aria-hidden="true" />
        <p className="leading-snug">
          <span className="font-semibold text-white">Firebase setup required:</span>{' '}
          Add your Firebase Web SDK credentials in{' '}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white">.env</code>{' '}
          (see <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white">.env.example</code>) or{' '}
          <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-white">firebase-applet-config.json</code>{' '}
          to enable sign-in and Cloud Firestore persistence.
        </p>
      </div>
    </div>
  );
}
