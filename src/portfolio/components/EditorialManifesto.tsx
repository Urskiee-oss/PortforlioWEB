import React, { useRef } from 'react';
import clsx from 'clsx';
import { motion, useScroll, useTransform, type MotionValue } from 'motion/react';

interface EditorialManifestoProps {
  quote?: string;
}

const DEFAULT_QUOTE =
  'Every frame holds a pulse — honest light, intentional movement, and rhythmic pacing that turn fleeting moments into lasting cinema.';

const ScrubWord: React.FC<{
  word: string;
  range: [number, number];
  progress: MotionValue<number>;
  isAccent: boolean;
}> = ({ word, range, progress, isAccent }) => {
  const opacity = useTransform(progress, range, [0.16, 1]);
  const y = useTransform(progress, range, [8, 0]);

  return (
    <motion.span
      style={{ opacity, y }}
      className={clsx(
        'mr-[0.28em] inline-block will-change-transform',
        isAccent && 'font-serif-editorial text-[1.12em] font-medium text-[var(--accent)]',
      )}
    >
      {word}
    </motion.span>
  );
};

export const EditorialManifesto: React.FC<EditorialManifestoProps> = ({ quote }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.85', 'end 0.4'],
  });

  const floatUp = useTransform(scrollYProgress, [0, 1], [36, -36]);
  const floatDown = useTransform(scrollYProgress, [0, 1], [-28, 28]);

  const text = (quote && quote.trim()) || DEFAULT_QUOTE;
  const words = text.split(/\s+/).filter(Boolean);

  const accentKeywords = new Set([
    'pulse',
    'light,',
    'light',
    'movement,',
    'movement',
    'cinema.',
    'cinema',
    'stories.',
    'stories',
    'pacing',
  ]);

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      aria-label="Creative philosophy"
      className="relative overflow-hidden border-t border-[var(--line)] bg-[var(--bg)] px-[var(--pad)] py-24 sm:py-34"
    >
      {/* Parallax Floating Camera Telemetry Chips */}
      <motion.div
        aria-hidden="true"
        style={{ y: floatUp }}
        className="font-mono-tech pointer-events-none absolute top-12 left-[8%] hidden rounded-full border border-[var(--line)] bg-[var(--surface)]/80 px-3.5 py-1 text-[10px] tracking-[0.18em] text-[var(--muted)] uppercase backdrop-blur-md lg:inline-flex"
      >
        24.000 FPS · 180° SHUTTER
      </motion.div>

      <motion.div
        aria-hidden="true"
        style={{ y: floatDown }}
        className="font-mono-tech pointer-events-none absolute right-[9%] bottom-12 hidden rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3.5 py-1 text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase backdrop-blur-md lg:inline-flex"
      >
        RAW CAPTURE → DAVINCI WIDE GAMUT
      </motion.div>

      <div className="mx-auto max-w-[1120px] text-center">
        <p className="font-mono-tech m-0 mb-6 inline-flex items-center gap-2 text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">
          <span>✦</span>
          <span>Director’s Visual Manifesto</span>
          <span>✦</span>
        </p>

        <h2 className="font-display m-0 text-[clamp(1.85rem,4vw,3.5rem)] leading-[1.18] font-bold tracking-[-0.03em] text-[var(--text)]">
          {words.map((word, i) => {
            const start = i / words.length;
            const end = Math.min(1, start + 1.5 / words.length);
            const clean = word.toLowerCase();
            return (
              <ScrubWord
                key={`${word}-${i}`}
                word={word}
                range={[start, end]}
                progress={scrollYProgress}
                isAccent={accentKeywords.has(clean)}
              />
            );
          })}
        </h2>
      </div>
    </section>
  );
};
