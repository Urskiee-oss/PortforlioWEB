import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from 'motion/react';
import { ChevronDown } from 'lucide-react';

export const CINEMA_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface RevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}

export const Reveal: React.FC<RevealProps> = ({
  children,
  delay = 0,
  y = 26,
  className,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.78, delay, ease: CINEMA_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface CinemaChapterProps {
  id?: string;
  ariaLabel?: string;
  initiallyActive?: boolean;
  className?: string;
  innerClassName?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

/**
 * Full-screen scroll-snap chapter stage:
 * Keeps chapter contents completely hidden (opacity 0) until scrolled into the active viewport band,
 * and fades previous chapters out so only the active section's content is ever visible on screen.
 */
export const CinemaChapter: React.FC<CinemaChapterProps> = ({
  id,
  ariaLabel,
  initiallyActive = false,
  className,
  innerClassName,
  style,
  children,
}) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inCenterBand = useInView(sectionRef, {
    margin: '-36% 0px -36% 0px',
    amount: 'some',
  });
  const [atTop, setAtTop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.scrollY < 120 : true,
  );

  useEffect(() => {
    if (!initiallyActive) return;
    const onScroll = () => {
      setAtTop(window.scrollY < 120);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [initiallyActive]);

  const isActive = inCenterBand || (initiallyActive && atTop);

  return (
    <section
      id={id}
      ref={sectionRef}
      aria-label={ariaLabel}
      style={style}
      className={clsx(
        'cinema-chapter relative flex flex-col justify-center overflow-x-clip',
        className,
      )}
    >
      <motion.div
        initial={initiallyActive ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 36, scale: 0.985 }}
        animate={
          isActive
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: 32, scale: 0.985 }
        }
        transition={{ duration: 0.65, ease: CINEMA_EASE }}
        className={clsx(
          'w-full will-change-[transform,opacity]',
          !isActive && 'pointer-events-none select-none',
          innerClassName,
        )}
      >
        {children}
      </motion.div>
    </section>
  );
};

export const AnimatedCounter: React.FC<{
  target: number;
  suffix?: string;
  durationMs?: number;
}> = ({ target, suffix = '', durationMs = 1200 }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, target, durationMs]);

  return (
    <span ref={ref}>
      {val}
      {suffix}
    </span>
  );
};

export const AmbientCinemaGlow: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden opacity-60"
    >
      <motion.div
        animate={{
          x: ['-4%', '5%', '-2%'],
          y: ['-3%', '4%', '-1%'],
          scale: [1, 1.08, 1],
        }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-36 right-[8%] h-[420px] w-[420px] rounded-full blur-[130px]"
        style={{ background: 'radial-gradient(circle, var(--accent-soft), transparent 70%)' }}
      />
      <motion.div
        animate={{
          x: ['3%', '-4%', '2%'],
          y: ['2%', '-5%', '3%'],
          scale: [1.05, 0.96, 1.05],
        }}
        transition={{ duration: 28, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-[-12%] left-[6%] h-[380px] w-[380px] rounded-full blur-[130px]"
        style={{ background: 'radial-gradient(circle, var(--accent-soft), transparent 72%)' }}
      />
    </div>
  );
};

/**
 * Standout Hero Scroll-Down Animation:
 * Rotating SVG circular typography medallion + breathing tungsten aperture + laser drop track,
 * linked to scroll progress so it glides & fades smoothly as the user scrolls into #work.
 */
export const HeroScrollMedallion: React.FC<{ targetHref?: string }> = ({
  targetHref = '#work',
}) => {
  const { scrollY } = useScroll();
  const opacity = useTransform(scrollY, [0, 260], [1, 0]);
  const yOffset = useTransform(scrollY, [0, 260], [0, 34]);
  const scale = useTransform(scrollY, [0, 260], [1, 0.88]);

  return (
    <motion.a
      href={targetHref}
      aria-label="Scroll down to explore selected projects"
      data-cursor="SCROLL DOWN"
      style={{ opacity, y: yOffset, scale }}
      className="group relative mx-auto mt-2 inline-flex flex-col items-center gap-2 select-none"
    >
      <div className="relative grid h-24 w-24 place-items-center rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/65 shadow-[var(--shadow-md)] backdrop-blur-xl transition-colors duration-300 group-hover:border-[var(--accent)]">
        {/* Orbiting Typography Ring */}
        <motion.svg
          animate={{ rotate: 360 }}
          transition={{ duration: 16, repeat: Infinity, ease: 'linear' }}
          viewBox="0 0 120 120"
          className="h-22 w-22"
          aria-hidden="true"
        >
          <defs>
            <path
              id="scrollMedallionCircle"
              d="M 60, 60 m -43, 0 a 43,43 0 1,1 86,0 a 43,43 0 1,1 -86,0"
            />
          </defs>
          <text
            fill="currentColor"
            className="font-mono-tech text-[8.7px] font-medium tracking-[0.23em] text-[var(--neutral)] uppercase"
          >
            <textPath href="#scrollMedallionCircle" startOffset="0%">
              SCROLL DOWN • EXPLORE WORK •
            </textPath>
          </text>
        </motion.svg>

        {/* Center Pulsing Aperture & Bouncing Chevron */}
        <div className="absolute inset-0 grid place-items-center">
          <motion.div
            animate={{ y: [0, 4, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            className="grid h-9 w-9 place-items-center rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)] transition-colors group-hover:bg-[var(--accent)] group-hover:text-[#0a0a0b]"
          >
            <ChevronDown className="h-4 w-4" />
          </motion.div>
        </div>
      </div>

      {/* Animated Vertical Laser Drop Line */}
      <div className="relative h-9 w-[1.5px] overflow-hidden rounded-full bg-[var(--line-strong)]">
        <motion.span
          animate={{ y: ['-100%', '220%'] }}
          transition={{ duration: 1.65, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-x-0 top-0 h-4 rounded-full"
          style={{ background: 'linear-gradient(180deg, transparent, var(--accent), var(--text))' }}
        />
      </div>
    </motion.a>
  );
};

/**
 * Scroll-Velocity Kinetic Marquee:
 * Accelerates and reverses direction smoothly in response to real scroll velocity!
 */
function wrapRange(min: number, max: number, v: number): number {
  const rangeSize = max - min;
  return ((((v - min) % rangeSize) + rangeSize) % rangeSize) + min;
}

export const VelocityMarquee: React.FC<{
  items: string[];
  baseVelocity?: number;
}> = ({ items, baseVelocity = -3.2 }) => {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 50,
    stiffness: 380,
  });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 4.2], {
    clamp: false,
  });
  const skewX = useTransform(smoothVelocity, [-1200, 0, 1200], [5, 0, -5]);

  const x = useTransform(baseX, (v) => `${wrapRange(-50, 0, v)}%`);
  const directionFactor = useRef<number>(1);

  useAnimationFrame((_t, delta) => {
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000);
    const vf = velocityFactor.get();
    if (vf < 0) directionFactor.current = -1;
    else if (vf > 0) directionFactor.current = 1;

    moveBy += directionFactor.current * moveBy * Math.min(5, Math.abs(vf));
    baseX.set(baseX.get() + moveBy);
  });

  return (
    <div
      aria-hidden="true"
      className="relative overflow-hidden border-b border-[var(--line)] bg-[var(--bg-charcoal)] py-4 select-none"
    >
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-20"
        style={{ background: 'linear-gradient(90deg, var(--bg-charcoal), transparent)' }}
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-20"
        style={{ background: 'linear-gradient(270deg, var(--bg-charcoal), transparent)' }}
      />

      <motion.div style={{ x, skewX }} className="flex w-max items-center gap-8 will-change-transform">
        {[0, 1, 2, 3].map((dup) => (
          <React.Fragment key={dup}>
            {items.map((label, idx) => (
              <span
                key={`${dup}-${label}-${idx}`}
                className={clsx(
                  'inline-flex items-center gap-8 whitespace-nowrap',
                  idx % 2 === 1
                    ? 'font-serif-editorial text-xl font-medium text-[var(--text)] sm:text-2xl'
                    : 'font-display text-sm font-semibold tracking-[0.15em] text-[var(--neutral)] uppercase sm:text-base',
                )}
              >
                <span>{label}</span>
                <span className="text-sm text-[var(--accent)] not-italic">✦</span>
              </span>
            ))}
          </React.Fragment>
        ))}
      </motion.div>
    </div>
  );
};

export function useManilaClock(): string {
  const [label, setLabel] = useState<string>('');

  useEffect(() => {
    const update = () => {
      try {
        const fmt = new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Manila',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        }).format(new Date());
        setLabel(`MNL · ${fmt} GMT+8`);
      } catch {
        setLabel('MNL · GMT+8');
      }
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, []);

  return label;
}
