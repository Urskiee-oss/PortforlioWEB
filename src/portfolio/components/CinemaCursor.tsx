import React, { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';

export const CinemaCursor: React.FC = () => {
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [cursorLabel, setCursorLabel] = useState<string>('');
  const [isPressed, setIsPressed] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduceMotion) return;
    setEnabled(true);

    let targetX = -100;
    let targetY = -100;
    let curX = -100;
    let curY = -100;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      }

      const el = e.target as HTMLElement | null;
      if (el?.closest?.('iframe, video')) {
        setIsHidden(true);
        return;
      }
      setIsHidden(false);
      const innerButton = el?.closest?.('button, a');
      const cursorHost = el?.closest?.('[data-cursor]') as HTMLElement | null;
      if (innerButton && innerButton !== cursorHost) {
        setCursorLabel('');
        setIsInteractive(true);
      } else if (cursorHost) {
        setCursorLabel(cursorHost.dataset.cursor || '');
        setIsInteractive(true);
      } else if (el?.closest?.('a, button, input, select, textarea, [role="button"]')) {
        setCursorLabel('');
        setIsInteractive(true);
      } else {
        setCursorLabel('');
        setIsInteractive(false);
      }
    };

    const onDown = () => setIsPressed(true);
    const onUp = () => setIsPressed(false);
    const onDocLeave = () => setIsHidden(true);
    const onWindowBlur = () => {
      if (document.activeElement?.tagName === 'IFRAME') setIsHidden(true);
    };

    const tick = () => {
      curX += (targetX - curX) * 0.18;
      curY += (targetY - curY) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${curX.toFixed(1)}px, ${curY.toFixed(1)}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onDocLeave);
    window.addEventListener('blur', onWindowBlur);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.removeEventListener('mouseleave', onDocLeave);
      window.removeEventListener('blur', onWindowBlur);
      cancelAnimationFrame(rafId);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      {/* Crisp center dot */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className={clsx(
          'pointer-events-none fixed top-0 left-0 z-[220] -ml-1 -mt-1 h-2 w-2 rounded-full bg-[var(--accent)] mix-blend-difference transition-opacity duration-200',
          isHidden ? 'opacity-0' : 'opacity-100',
        )}
      />
      {/* Trailing magnetic viewfinder ring / pill */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className={clsx(
          'pointer-events-none fixed top-0 left-0 z-[219] transition-opacity duration-200',
          isHidden ? 'opacity-0' : 'opacity-100',
        )}
      >
        <div
          className={clsx(
            '-translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-full border transition-all duration-200',
            cursorLabel
              ? 'h-9 border-[#e8c07d]/80 bg-[#0a0a0c]/90 px-3.5 shadow-xl backdrop-blur-md'
              : isInteractive
                ? 'h-11 w-11 border-[var(--accent)] bg-[var(--accent)]/10'
                : 'h-8 w-8 border-[var(--text)]/35 bg-transparent',
            isPressed && 'scale-90',
          )}
        >
          {cursorLabel && (
            <span className="font-mono-tech whitespace-nowrap text-[10px] font-semibold tracking-[0.14em] text-[#e8c07d] uppercase">
              {cursorLabel}
            </span>
          )}
        </div>
      </div>
    </>
  );
};
