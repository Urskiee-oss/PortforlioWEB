import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { motion, useScroll, useSpring } from 'motion/react';

const CHAPTERS = [
  { id: 'top', code: '00', label: 'Hero' },
  { id: 'work', code: '01', label: 'Work' },
  { id: 'manifesto', code: '✦', label: 'Vision' },
  { id: 'gear', code: '02', label: 'Kit' },
  { id: 'experience', code: '03', label: 'Creds' },
  { id: 'about', code: '04', label: 'About' },
  { id: 'services', code: '05', label: 'Services' },
  { id: 'contact', code: '06', label: 'Book' },
];

function formatSmpteTimecode(progress: number): string {
  // Map 0..1 page scroll to a 2-minute 24fps master reel timecode (00:00:00:00 -> 00:02:00:00)
  const totalFrames = Math.round(Math.max(0, Math.min(1, progress)) * 120 * 24);
  const frames = totalFrames % 24;
  const totalSeconds = Math.floor(totalFrames / 24);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `00:${pad(minutes)}:${pad(seconds)}:${pad(frames)}`;
}

export const ScrollTelemetryRail: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 260, damping: 32 });
  const [pct, setPct] = useState(0);
  const [activeChapter, setActiveChapter] = useState('top');

  useEffect(() => {
    const unsub = scrollYProgress.on('change', (v) => setPct(v));
    const onScroll = () => {
      const probe = window.scrollY + window.innerHeight * 0.4;
      let cur = 'top';
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (el && probe >= el.offsetTop) cur = ch.id;
      }
      setActiveChapter(cur);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      unsub();
      window.removeEventListener('scroll', onScroll);
    };
  }, [scrollYProgress]);

  return (
    <aside
      aria-label="Scroll chapter navigation and cinema timecode"
      className="group/rail fixed top-1/2 right-2.5 z-[65] hidden -translate-y-1/2 flex-col items-end gap-2 select-none xl:flex"
    >
      {/* Live 24fps SMPTE Timecode Readout (reveals cleanly on rail hover) */}
      <div className="font-mono-tech pointer-events-none flex translate-x-1 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--glass-strong)] px-2.5 py-1 text-[9px] tracking-[0.13em] text-[var(--accent)] opacity-0 shadow-lg backdrop-blur-md transition-all duration-200 group-hover/rail:translate-x-0 group-hover/rail:opacity-100">
        <span className="h-1.5 w-1.5 rounded-full bg-[#ef4444]" />
        <span>TC {formatSmpteTimecode(pct)}</span>
      </div>

      {/* Slim Chapter Dots + Vertical Progress Track */}
      <div className="relative flex flex-col items-center gap-2.5 rounded-full border border-[var(--line)] bg-[var(--glass-strong)] px-2 py-3 shadow-xl backdrop-blur-xl">
        {/* Background vertical hairline */}
        <div className="pointer-events-none absolute top-3.5 left-1/2 bottom-3.5 w-[1.5px] -translate-x-1/2 bg-[var(--line)]">
          <motion.div
            style={{ scaleY: smoothProgress, transformOrigin: 'top' }}
            className="h-full w-full bg-[var(--accent)]"
          />
        </div>

        {CHAPTERS.map((ch) => {
          const active = activeChapter === ch.id;
          return (
            <a
              key={ch.id}
              href={`#${ch.id}`}
              title={`Jump to ${ch.label}`}
              className="group relative z-10 grid h-3.5 w-3.5 place-items-center"
            >
              <span
                className={clsx(
                  'font-mono-tech pointer-events-none absolute right-6 whitespace-nowrap rounded-md border border-[var(--line)] bg-[var(--glass-strong)] px-2 py-0.5 text-[9px] tracking-[0.14em] uppercase shadow-md backdrop-blur-md transition-all duration-200',
                  active
                    ? 'translate-x-0 text-[var(--accent)] opacity-100 font-semibold'
                    : 'translate-x-1 text-[var(--text)] opacity-0 group-hover:translate-x-0 group-hover:opacity-100',
                )}
              >
                {ch.label}
              </span>
              <span
                className={clsx(
                  'block rounded-full border transition-all duration-200',
                  active
                    ? 'h-2.5 w-2.5 border-[var(--accent)] bg-[var(--accent)] shadow-[0_0_8px_var(--accent)]'
                    : 'h-2 w-2 border-[var(--line-strong)] bg-[var(--bg)] group-hover:border-[var(--accent)]',
                )}
              />
            </a>
          );
        })}
      </div>
    </aside>
  );
};
