import React, { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  ArrowUpRight,
  Award,
  Camera,
  Check,
  Copy,
  FileText,
  Film,
  Grid2x2,
  Mail,
  Moon,
  Palette,
  Search,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { SiteData, WorkItem } from '@/types/site';
import { getProjectSlides } from '@/lib/media';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  site: SiteData;
  publishedItems: Array<{ item: WorkItem; globalIndex: number }>;
  colorScheme: 'dark' | 'light';
  onToggleColorScheme: () => void;
  onOpenProject: (globalIndex: number, mode?: 'media' | 'compare' | 'sheet') => void;
  onOpenDossier?: () => void;
}

interface PaletteAction {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  run: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  site,
  publishedItems,
  colorScheme,
  onToggleColorScheme,
  onOpenProject,
  onOpenDossier,
}) => {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copiedToast, setCopiedToast] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const actions = useMemo<PaletteAction[]>(() => {
    const projectActions: PaletteAction[] = publishedItems.map(({ item, globalIndex }) => {
      const count = getProjectSlides(item).length;
      return {
        id: `proj-${item.id}`,
        group: 'Projects & Films',
        title: item.title,
        subtitle: `${item.category} · ${item.tag}${count > 1 ? ` · ${count} frames` : ''}`,
        icon:
          item.mediaType === 'video' ? (
            <Film className="h-4 w-4 text-[#e8c07d]" />
          ) : (
            <Camera className="h-4 w-4 text-[#e8c07d]" />
          ),
        run: () => {
          onClose();
          onOpenProject(globalIndex, 'media');
        },
      };
    });

    const sheetActions: PaletteAction[] = publishedItems
      .filter(({ item }) => getProjectSlides(item).length > 1)
      .map(({ item, globalIndex }) => {
        const count = getProjectSlides(item).length;
        return {
          id: `sheet-${item.id}`,
          group: 'Contact Sheets',
          title: `${item.title} — Contact Sheet`,
          subtitle: `Inspect all ${count} frames side-by-side`,
          icon: <Grid2x2 className="h-4 w-4 text-[#e8c07d]" />,
          run: () => {
            onClose();
            onOpenProject(globalIndex, 'sheet');
          },
        };
      });

    const navActions: PaletteAction[] = [
      {
        id: 'jump-work',
        group: 'Interactive Sections',
        title: 'Browse Selected Projects',
        subtitle: 'Switch between Bento, 35mm Filmstrip, and Hover Index',
        icon: <Palette className="h-4 w-4 text-[#e8c07d]" />,
        run: () => {
          onClose();
          document.getElementById('work')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'jump-experience',
        group: 'Interactive Sections',
        title: 'View Experience & Credentials',
        subtitle: 'Production timeline, verified disciplines & technical proficiency',
        icon: <Award className="h-4 w-4 text-[#e8c07d]" />,
        run: () => {
          onClose();
          document.getElementById('experience')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'open-dossier',
        group: 'Booking & Studio',
        title: 'Open Studio Capability Dossier & Save vCard',
        subtitle: 'Printable creative credentials sheet & 1-click .vcf contact card',
        icon: <FileText className="h-4 w-4 text-[#e8c07d]" />,
        run: () => {
          onClose();
          onOpenDossier?.();
        },
      },
      {
        id: 'jump-contact',
        group: 'Booking & Studio',
        title: 'Configure Shoot & Commission Brief',
        subtitle: 'Interactive deliverable estimator & inquiry form',
        icon: <Mail className="h-4 w-4 text-[#e8c07d]" />,
        run: () => {
          onClose();
          document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
        },
      },
      {
        id: 'copy-email',
        group: 'Booking & Studio',
        title: `Copy Booking Email (${site.contact?.email || 'urielfykeux@gmail.com'})`,
        subtitle: 'Copy direct email address to clipboard',
        icon: copiedToast ? (
          <Check className="h-4 w-4 text-[#4ade80]" />
        ) : (
          <Copy className="h-4 w-4 text-[#e8c07d]" />
        ),
        run: async () => {
          try {
            await navigator.clipboard.writeText(site.contact?.email || '');
            setCopiedToast(true);
            setTimeout(() => {
              setCopiedToast(false);
              onClose();
            }, 700);
          } catch {
            onClose();
          }
        },
      },
      {
        id: 'toggle-theme',
        group: 'Booking & Studio',
        title:
          colorScheme === 'light'
            ? 'Switch to Dark Cinema Mode'
            : 'Switch to Warm Gallery Light Mode',
        subtitle: 'Toggle studio viewing ambiance',
        icon:
          colorScheme === 'light' ? (
            <Moon className="h-4 w-4 text-[#e8c07d]" />
          ) : (
            <Sun className="h-4 w-4 text-[#e8c07d]" />
          ),
        run: () => {
          onToggleColorScheme();
          onClose();
        },
      },
      {
        id: 'open-admin',
        group: 'Booking & Studio',
        title: 'Launch Admin Studio (/admin)',
        subtitle: 'Manage portfolio, Hero Showreel, and publish to GitHub',
        icon: <Settings className="h-4 w-4 text-[#e8c07d]" />,
        run: () => {
          window.location.href = '/admin';
        },
      },
    ];

    return [...projectActions, ...sheetActions, ...navActions];
  }, [publishedItems, site.contact?.email, colorScheme, copiedToast, onClose, onOpenProject, onToggleColorScheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter((a) =>
      `${a.title} ${a.subtitle} ${a.group}`.toLowerCase().includes(q),
    );
  }, [actions, query]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0,
        );
      } else if (e.key === 'Enter' && filtered[selectedIdx]) {
        e.preventDefault();
        filtered[selectedIdx].run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, selectedIdx, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Command Palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[180] flex items-start justify-center bg-black/75 p-4 pt-[12vh] backdrop-blur-xl"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/16 bg-[#111116]/98 text-[#f5f4f0] shadow-2xl">
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#e8c07d]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to project, contact sheet, dossier, or action..."
            className="flex-1 bg-transparent text-sm text-white placeholder:text-[#8c8a84] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-white/12 p-1 text-[#8c8a84] hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[56vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#8c8a84]">
              No matching studio commands or projects.
            </p>
          ) : (
            filtered.map((act, idx) => {
              const active = idx === selectedIdx;
              const prevGroup = idx > 0 ? filtered[idx - 1].group : '';
              return (
                <React.Fragment key={act.id}>
                  {act.group !== prevGroup && (
                    <div className="font-mono-tech px-3 pt-2.5 pb-1 text-[10px] tracking-[0.18em] text-[#8c8a84] uppercase">
                      {act.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => act.run()}
                    className={clsx(
                      'flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                      active ? 'bg-white/10 text-white' : 'text-[#d4d1ca] hover:bg-white/6',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-black/50">
                        {act.icon}
                      </span>
                      <div className="min-w-0">
                        <p className="m-0 truncate text-xs font-semibold text-white">
                          {act.title}
                        </p>
                        <p className="m-0 truncate text-[11px] text-[#8c8a84]">{act.subtitle}</p>
                      </div>
                    </div>
                    <ArrowUpRight
                      className={clsx(
                        'h-3.5 w-3.5 shrink-0 transition-opacity',
                        active ? 'text-[#e8c07d] opacity-100' : 'opacity-30',
                      )}
                    />
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="font-mono-tech flex items-center justify-between border-t border-white/10 bg-[#0b0b0e] px-4 py-2 text-[10px] text-[#8c8a84]">
          <span>↑↓ Navigate · ↵ Open · ESC Close</span>
          <span className="text-[#e8c07d]">uri.visuals Quick Jump</span>
        </div>
      </div>
    </div>
  );
};
