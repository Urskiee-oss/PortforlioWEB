import React, { useEffect, useState } from 'react';
import clsx from 'clsx';
import { ArrowUpRight, Command, Menu, Moon, Search, Sun, X } from 'lucide-react';
import type { PortfolioCategory } from '@/types/site';

interface FloatingNavProps {
  shortName: string;
  colorScheme: 'dark' | 'light';
  onToggleColorScheme: () => void;
  onSelectCategory: (cat: 'all' | PortfolioCategory) => void;
  onOpenCommandPalette: () => void;
  hasEditingWork: boolean;
}

export const FloatingNav: React.FC<FloatingNavProps> = ({
  shortName,
  colorScheme,
  onToggleColorScheme,
  onSelectCategory,
  onOpenCommandPalette,
  hasEditingWork,
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [activeSection, setActiveSection] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const sections = ['work', 'color-lab', 'gear', 'about', 'services', 'contact'];
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      setScrollPct(docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0);

      const probe = y + window.innerHeight * 0.36;
      let current = '';
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && probe >= el.offsetTop) current = id;
      }
      setActiveSection(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  const brandParts = (shortName || 'uri.visuals').split('.');

  const jumpCategory = (cat: 'all' | PortfolioCategory) => {
    onSelectCategory(cat);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Top Cinema Hairline Scroll Progress */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[85] h-[2px] bg-transparent">
        <div
          className="h-full transition-[width] duration-150 ease-out"
          style={{
            width: `${scrollPct}%`,
            background: 'linear-gradient(90deg, var(--accent), var(--text))',
          }}
        />
      </div>

      <header
        className={clsx(
          'pointer-events-none fixed inset-x-0 top-0 z-[75] px-[var(--pad)] transition-all duration-500',
          scrolled ? 'pt-3 pb-1.5' : 'py-4 sm:py-5',
        )}
      >
        <div
          className={clsx(
            'pointer-events-auto mx-auto flex w-full items-center justify-between gap-3 rounded-full border transition-all duration-500',
            scrolled
              ? 'max-w-[1180px] border-[var(--line)] bg-[var(--glass)] px-5 py-2 shadow-[var(--shadow-md)] backdrop-blur-xl'
              : 'max-w-[1400px] border-transparent bg-transparent py-1',
          )}
        >
          <a
            href="#top"
            className="font-display inline-flex items-baseline text-lg font-extrabold tracking-tight whitespace-nowrap sm:text-xl"
          >
            {brandParts.map((part, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <span className="text-[var(--accent)]">.</span>}
                <span>{part}</span>
              </React.Fragment>
            ))}
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 text-[13px] font-medium lg:flex" aria-label="Primary">
            <a
              href="#work"
              onClick={() => jumpCategory('all')}
              className={clsx(
                'relative rounded-full px-3.5 py-1.5 transition-colors',
                activeSection === 'work'
                  ? 'bg-[var(--text)]/10 text-[var(--text)]'
                  : 'text-[var(--neutral)] hover:bg-[var(--text)]/6 hover:text-[var(--text)]',
              )}
            >
              Work
            </a>
            <a
              href="#color-lab"
              className={clsx(
                'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 transition-colors',
                activeSection === 'color-lab'
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold'
                  : 'text-[var(--neutral)] hover:bg-[var(--text)]/6 hover:text-[var(--text)]',
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
              <span>Color Lab</span>
            </a>
            <a
              href="#gear"
              className={clsx(
                'rounded-full px-3.5 py-1.5 transition-colors',
                activeSection === 'gear'
                  ? 'bg-[var(--text)]/10 text-[var(--text)]'
                  : 'text-[var(--neutral)] hover:bg-[var(--text)]/6 hover:text-[var(--text)]',
              )}
            >
              Kit &amp; Rig
            </a>
            {hasEditingWork && (
              <a
                href="#work"
                onClick={() => jumpCategory('editing')}
                className="rounded-full px-3.5 py-1.5 text-[var(--neutral)] transition-colors hover:bg-[var(--text)]/6 hover:text-[var(--text)]"
              >
                Editing
              </a>
            )}
            <a
              href="#about"
              className={clsx(
                'rounded-full px-3.5 py-1.5 transition-colors',
                activeSection === 'about'
                  ? 'bg-[var(--text)]/10 text-[var(--text)]'
                  : 'text-[var(--neutral)] hover:bg-[var(--text)]/6 hover:text-[var(--text)]',
              )}
            >
              About
            </a>
            <a
              href="#services"
              className={clsx(
                'rounded-full px-3.5 py-1.5 transition-colors',
                activeSection === 'services'
                  ? 'bg-[var(--text)]/10 text-[var(--text)]'
                  : 'text-[var(--neutral)] hover:bg-[var(--text)]/6 hover:text-[var(--text)]',
              )}
            >
              Services
            </a>
            <a
              href="#contact"
              className="ml-1.5 inline-flex items-center gap-1.5 rounded-full border border-[var(--line-strong)] bg-[var(--text)]/6 px-4 py-2 text-[11px] font-semibold tracking-[0.08em] uppercase transition-all hover:border-[var(--text)] hover:bg-[var(--text)] hover:text-[var(--bg)]"
            >
              <span>Book Shoot</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Cmd+K Quick Search Pill */}
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Quick Jump & Project Finder (Cmd/Ctrl + K)"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/55 px-3 text-xs text-[var(--neutral)] backdrop-blur-md transition-colors hover:border-[var(--accent-line)] hover:text-[var(--text)]"
            >
              <Search className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">Quick Jump</span>
              <kbd className="font-mono-tech hidden items-center gap-0.5 rounded border border-[var(--line)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] text-[var(--muted)] md:inline-flex">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <button
              type="button"
              onClick={onToggleColorScheme}
              title={
                colorScheme === 'light'
                  ? 'Switch to Dark Cinema Mode'
                  : 'Switch to Warm Gallery Light Mode'
              }
              aria-label="Toggle Dark / Light Studio Mode"
              className="grid h-9 w-9 place-items-center rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/55 text-[var(--text)] backdrop-blur-md transition-all hover:rotate-12 hover:border-[var(--accent-line)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
            >
              {colorScheme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="grid h-9 w-9 place-items-center rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/60 text-[var(--text)] backdrop-blur-md lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Fullscreen Glass Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-5 bg-[var(--glass-strong)] p-8 backdrop-blur-2xl lg:hidden">
          <a
            href="#work"
            onClick={() => jumpCategory('all')}
            className="font-display text-2xl font-bold"
          >
            Selected Work
          </a>
          <a
            href="#color-lab"
            onClick={() => setMobileOpen(false)}
            className="font-display text-2xl font-bold text-[var(--accent)]"
          >
            Color Grading Lab
          </a>
          <a
            href="#about"
            onClick={() => setMobileOpen(false)}
            className="font-display text-2xl font-bold"
          >
            About
          </a>
          <a
            href="#services"
            onClick={() => setMobileOpen(false)}
            className="font-display text-2xl font-bold"
          >
            Services
          </a>
          <a
            href="#contact"
            onClick={() => setMobileOpen(false)}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-[var(--text)] px-7 py-3.5 text-xs font-semibold tracking-[0.1em] text-[var(--bg)] uppercase"
          >
            <span>Book Shoot</span>
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      )}
    </>
  );
};
