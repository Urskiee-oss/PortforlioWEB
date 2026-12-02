import React, { useRef } from 'react';
import clsx from 'clsx';
import { motion, useInView } from 'motion/react';
import { CinemaChapter, CINEMA_EASE } from './MotionPrimitives';

interface EditorialManifestoProps {
  quote?: string;
}

const DEFAULT_QUOTE =
  'Every frame holds a pulse — honest light, intentional movement, and rhythmic pacing that turn fleeting moments into lasting cinema.';

export const EditorialManifesto: React.FC<EditorialManifestoProps> = ({ quote }) => {
  const quoteRef = useRef<HTMLHeadingElement | null>(null);
  const inView = useInView(quoteRef, { margin: '-34% 0px -34% 0px', amount: 'some' });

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
    <CinemaChapter
      id="manifesto"
      ariaLabel="Creative philosophy"
      className="bg-[var(--bg)] px-[var(--pad)] py-24"
    >
      <div className="mx-auto max-w-[1080px] text-center">
        <p className="font-mono-tech m-0 mb-6 inline-flex items-center gap-2 text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">
          <span>✦</span>
          <span>Director’s Visual Manifesto</span>
          <span>✦</span>
        </p>

        <h2
          ref={quoteRef}
          className="font-display m-0 text-[clamp(1.9rem,4.1vw,3.6rem)] leading-[1.18] font-bold tracking-[-0.03em] text-[var(--text)]"
        >
          {words.map((word, i) => {
            const clean = word.toLowerCase();
            const isAccent = accentKeywords.has(clean);
            return (
              <motion.span
                key={`${word}-${i}`}
                initial={{ opacity: 0, y: 14 }}
                animate={inView ? { opacity: 1, y: 0 } : { opacity: 0.14, y: 10 }}
                transition={{
                  duration: 0.55,
                  delay: inView ? Math.min(0.55, i * 0.025) : 0,
                  ease: CINEMA_EASE,
                }}
                className={clsx(
                  'mr-[0.28em] inline-block will-change-transform',
                  isAccent && 'font-serif-editorial text-[1.12em] font-medium text-[var(--accent)]',
                )}
              >
                {word}
              </motion.span>
            );
          })}
        </h2>
      </div>
    </CinemaChapter>
  );
};
