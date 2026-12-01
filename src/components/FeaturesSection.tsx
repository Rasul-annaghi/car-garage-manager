import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Heart, Search, Gauge, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const EASE_CINEMATIC: [number, number, number, number] = [0.22, 1, 0.36, 1];

const FEATURES = [
  {
    icon: Heart,
    title: 'Own, love, dream',
    description:
      'Separate the keys in your bay from serious shortlist contenders and lifelong poster icons with dedicated status tracking.',
  },
  {
    icon: Search,
    title: 'Find anything fast',
    description:
      'Filter by status, search instantly across make, model, or paint finish, and sort your collection by newest, year, or manufacturer.',
  },
  {
    icon: Gauge,
    title: 'Specs at a glance',
    description:
      'Keep model year, odometer mileage, exterior color, imagery, and personal build notes cleanly presented on every vehicle card.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by default',
    description:
      'Your garage belongs exclusively to you. Every vehicle record is isolated behind owner-only authentication and strict access rules.',
  },
] as const;

export function FeaturesSection() {
  const { user } = useAuth();
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      id="features"
      className="relative z-10 flex min-h-[100svh] flex-col border-t border-white/[0.06] bg-[#111111] shadow-[0_-24px_60px_rgba(0,0,0,0.85)]"
    >
      <section aria-labelledby="features-heading" className="mx-auto max-w-[1200px] px-5 py-24 sm:px-8 sm:py-32">
        {/* Centered Header */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: EASE_CINEMATIC }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E63946]">
            CRAFTED FOR COLLECTORS
          </p>
          <h2
            id="features-heading"
            className="headline-tight mt-4 text-3xl font-extrabold text-white sm:text-5xl"
          >
            Built for every chapter of your garage.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-balance text-base leading-relaxed text-[#8A8A8A]">
            No spreadsheets, no clutter. An obsidian-dark home designed around the vehicles you
            drive today and the ones you are chasing next.
          </p>
        </motion.div>

        {/* 4 Feature Cards */}
        <div className="mt-16 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <motion.article
                key={feature.title}
                initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: prefersReducedMotion ? 0 : 0.55,
                  delay: prefersReducedMotion ? 0 : index * 0.08,
                  ease: EASE_CINEMATIC,
                }}
                className="group flex flex-col rounded-2xl border border-[#262629] bg-[#161618] p-7 transition-colors duration-200 hover:border-white/15"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#E63946]/25 bg-[#E63946]/10 text-[#E63946]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-6 text-lg font-bold tracking-[-0.02em] text-white">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#8A8A8A]">
                  {feature.description}
                </p>
              </motion.article>
            );
          })}
        </div>

        {/* Bottom Editorial CTA */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: EASE_CINEMATIC }}
          className="mt-20 flex flex-col items-center justify-between gap-6 rounded-2xl border border-[#262629] bg-[#161618] px-7 py-10 text-center sm:flex-row sm:px-10 sm:text-left"
        >
          <div>
            <h3 className="headline-tight text-2xl font-extrabold text-white sm:text-3xl">
              Ready to park your first vehicle?
            </h3>
            <p className="mt-2 text-sm text-[#8A8A8A]">
              Create your private vault in seconds and start cataloging your collection.
            </p>
          </div>
          <Link
            to={user ? '/dashboard' : '/signup'}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#E63946] px-7 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#D62F3C] hover:shadow-[0_0_28px_rgba(230,57,70,0.45)]"
          >
            <span>{user ? 'Open your garage' : 'Start your garage'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </motion.div>
      </section>

      {/* Simple Dark Footer */}
      <footer className="mt-auto border-t border-[#262629] bg-[#0B0B0D]">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-5 py-8 sm:flex-row sm:px-8">
          <Link to="/" className="wordmark text-sm text-white">
            GARAGE
          </Link>
          <p className="text-xs text-[#8A8A8A]">
            © {new Date().getFullYear()} GARAGE. Personal automotive collection vault.
          </p>
          <div className="flex items-center gap-6 text-xs font-medium text-[#8A8A8A]">
            <Link to="/login" className="transition-colors hover:text-white">
              Sign in
            </Link>
            <Link to="/signup" className="transition-colors hover:text-white">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
