import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import type { IntroAnimationConfig } from '@/types/site';
import { STORAGE_KEYS } from '@/lib/studio-db';

interface ShutterIntroProps {
  config: IntroAnimationConfig;
  fallbackWord: string;
}

export const ShutterIntro: React.FC<ShutterIntroProps> = ({ config, fallbackWord }) => {
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (config?.enabled === false) return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (new URLSearchParams(window.location.search).has('preview')) return false;
    if (new URLSearchParams(window.location.search).has('project')) return false;
    try {
      if (sessionStorage.getItem(STORAGE_KEYS.introSeenSession) === '1') return false;
    } catch {
      // ignore
    }
    return true;
  });
  const [leaving, setLeaving] = useState(false);

  const dismiss = () => {
    if (leaving) return;
    setLeaving(true);
    try {
      sessionStorage.setItem(STORAGE_KEYS.introSeenSession, '1');
    } catch {
      // ignore
    }
    setTimeout(() => setVisible(false), 950);
  };

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(dismiss, 1850);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') dismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [visible]);

  if (!visible) return null;

  const word = config?.word || fallbackWord || 'uri.visuals';

  return (
    <div
      onClick={dismiss}
      aria-hidden="true"
      className={clsx(
        'fixed inset-0 z-[200] grid cursor-pointer place-items-center select-none',
        leaving && 'pointer-events-none',
      )}
    >
      <div
        className={clsx(
          'absolute inset-x-0 top-0 h-[50.5%] border-b border-[var(--line)] bg-[var(--bg)] transition-transform duration-[900ms] ease-[cubic-bezier(0.76,0,0.24,1)]',
          leaving && '-translate-y-[103%] delay-150',
        )}
      />
      <div
        className={clsx(
          'absolute inset-x-0 bottom-0 h-[50.5%] border-t border-[var(--line)] bg-[var(--bg)] transition-transform duration-[900ms] ease-[cubic-bezier(0.76,0,0.24,1)]',
          leaving && 'translate-y-[103%] delay-150',
        )}
      />

      <div
        className={clsx(
          'pointer-events-none absolute inset-6 sm:inset-10 opacity-45 transition-opacity duration-300',
          leaving && 'opacity-0',
        )}
      >
        <span className="vf-corner vf-corner--tl" />
        <span className="vf-corner vf-corner--tr" />
        <span className="vf-corner vf-corner--bl" />
        <span className="vf-corner vf-corner--br" />
      </div>

      <div
        className={clsx(
          'relative z-10 flex flex-col items-center gap-4 px-6 text-center transition-all duration-500',
          leaving && 'scale-95 opacity-0 blur-xs',
        )}
      >
        <svg className="h-14 w-14 overflow-visible" viewBox="0 0 100 100" fill="none">
          <circle
            className="intro-ring"
            cx="50"
            cy="50"
            r="44"
            pathLength="1"
            stroke="var(--text)"
            strokeWidth="3.5"
          />
          <path
            className="intro-blades"
            pathLength="1"
            d="M50 37L88.87 59.44M61.26 43.5L61.26 88.38M61.26 56.5L22.39 78.94M50 63L11.13 40.56M38.74 56.5L38.74 11.62M38.74 43.5L77.61 21.06"
            stroke="color-mix(in srgb, var(--text) 48%, transparent)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle className="intro-dot" cx="50" cy="50" r="7" fill="var(--accent)" />
        </svg>

        <p className="font-display m-0 flex overflow-hidden text-4xl font-bold tracking-tight sm:text-6xl">
          {[...word].map((ch, idx) => (
            <span
              key={idx}
              className={clsx('intro-letter', ch === '.' && 'text-[var(--accent)]')}
              style={{ animationDelay: `${0.16 + idx * 0.04}s` }}
            >
              {ch === ' ' ? '\u00A0' : ch}
            </span>
          ))}
        </p>

        <div className="h-[1.5px] w-44 overflow-hidden rounded-full bg-[var(--line)]">
          <span
            className="intro-bar-fill block h-full w-full"
            style={{ background: 'linear-gradient(90deg, var(--accent), var(--text))' }}
          />
        </div>

        <p className="font-mono-tech m-0 text-[11px] tracking-[0.26em] text-[var(--muted)] uppercase">
          {config?.tagline || 'Photography · Videography · Editing'}
        </p>
        <span className="font-mono-tech text-[10px] tracking-[0.2em] text-[var(--muted)]/60 uppercase">
          Click anywhere to enter
        </span>
      </div>
    </div>
  );
};
