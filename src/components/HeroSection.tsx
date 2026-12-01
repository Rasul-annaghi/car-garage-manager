import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';

const EASE_CINEMATIC: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function HeroSection() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [videoFailed, setVideoFailed] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion || videoFailed) return;
    const video = videoRef.current;
    if (!video) return;

    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Autoplay blocked by browser policy; poster remains visible cleanly
      });
    }
  }, [prefersReducedMotion, videoFailed]);

  const handleScrollToFeatures = (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    const target = document.getElementById('features');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  };

  const d = (seconds: number) => (prefersReducedMotion ? 0 : seconds);
  const dur = (seconds: number) => (prefersReducedMotion ? 0 : seconds);

  return (
    <section
      aria-label="Hero"
      className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#0B0B0D]"
    >
      {/* Obsidian fallback backdrop with subtle deep-blue glow on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#0B0B0D]"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 58% 68% at 72% 52%, rgba(11, 61, 145, 0.22), transparent 68%)',
        }}
      />

      {/* Poster fallback when reduced motion is enabled or video fails */}
      {(prefersReducedMotion || videoFailed) && !posterFailed && (
        <img
          src="/poster.jpg"
          alt=""
          aria-hidden="true"
          onError={() => setPosterFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-[65%_center]"
        />
      )}

      {/* Primary single-play 10s cinematic video */}
      {!prefersReducedMotion && !videoFailed && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 h-full w-full max-lg:[mask-image:none]! max-lg:[-webkit-mask-image:none]! lg:left-[10%] lg:w-[92%]"
          style={{
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 18%)',
            maskImage: 'linear-gradient(to right, transparent 0%, black 18%)',
          }}
        >
          <video
            ref={videoRef}
            className="h-full w-full object-cover object-center"
            autoPlay
            muted
            playsInline
            preload="auto"
            poster="/poster.jpg"
            aria-hidden="true"
            disablePictureInPicture
            onError={() => setVideoFailed(true)}
          >
            <source src="/hero.mp4" type="video/mp4" />
          </video>
        </div>
      )}

      {/* Desktop left-side readability gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden lg:block lg:bg-gradient-to-r lg:from-[#0B0B0D]/65 lg:via-[#0B0B0D]/20 lg:to-transparent"
      />

      {/* Mobile bottom-to-top gradient scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/75 to-transparent lg:hidden"
      />

      {/* Subtle bottom edge blend into Features section (#111111) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#111111] via-[#111111]/40 to-transparent"
      />

      {/* Hero Editorial Content */}
      <div className="relative z-10 mx-auto flex h-full w-full max-w-[1200px] flex-col justify-end px-5 pb-20 pt-24 sm:px-8 lg:mx-0 lg:max-w-none lg:justify-center lg:pb-0 lg:pl-12 lg:pr-8 lg:pt-16 xl:pl-16">
        <div className="w-full max-w-[560px]">
          {/* 1.05s - 1.75s: Masked 3-line headline reveal */}
          <h1 className="text-5xl font-black leading-[0.98] tracking-[-0.03em] text-white sm:text-6xl xl:text-7xl lg:[text-shadow:0_2px_18px_rgba(0,0,0,0.45)]">
            <span className="block overflow-hidden pb-1">
              <motion.span
                className="block"
                initial={prefersReducedMotion ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: dur(0.65), delay: d(1.05), ease: EASE_CINEMATIC }}
              >
                Your garage.
              </motion.span>
            </span>

            <span className="block overflow-hidden pb-1">
              <motion.span
                className="block text-[#E63946]"
                initial={prefersReducedMotion ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: dur(0.65), delay: d(1.3), ease: EASE_CINEMATIC }}
              >
                Beautifully
              </motion.span>
            </span>

            <span className="block overflow-hidden pb-1">
              <motion.span
                className="block"
                initial={prefersReducedMotion ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: dur(0.65), delay: d(1.55), ease: EASE_CINEMATIC }}
              >
                organised.
              </motion.span>
            </span>
          </h1>

          {/* 1.95s: Subheading */}
          <motion.p
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: dur(0.6), delay: d(1.95), ease: EASE_CINEMATIC }}
            className="mt-6 max-w-md text-balance text-base leading-relaxed text-[#A1A1AA] sm:text-lg lg:[text-shadow:0_2px_14px_rgba(0,0,0,0.45)]"
          >
            Track every car you own, love, or dream about. Specs, status and photos in one
            obsidian-dark place.
          </motion.p>

          {/* 2.30s: CTA buttons */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: dur(0.55), delay: d(2.3), ease: EASE_CINEMATIC }}
            className="mt-8 flex flex-wrap items-center gap-3.5"
          >
            <Link
              to="/signup"
              className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#E63946] px-7 py-3.5 text-sm font-semibold text-white transition-all duration-200 hover:bg-[#D62F3C] hover:shadow-[0_0_28px_rgba(230,57,70,0.45)]"
            >
              Start your garage
            </Link>

            <a
              href="#features"
              onClick={handleScrollToFeatures}
              className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full border border-white/20 bg-white/5 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition-all duration-200 hover:bg-white/10"
            >
              See features
            </a>
          </motion.div>
        </div>
      </div>

      {/* 2.80s: Bottom-center SCROLL cue */}
      <motion.div
        initial={prefersReducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: dur(0.45), delay: d(2.8), ease: EASE_CINEMATIC }}
        className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2"
      >
        <button
          type="button"
          onClick={handleScrollToFeatures}
          aria-label="Scroll to features"
          className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-400 transition-colors hover:text-white"
        >
          <span>SCROLL</span>
          <span aria-hidden="true">↓</span>
        </button>
      </motion.div>
    </section>
  );
}
