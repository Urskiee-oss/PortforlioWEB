import React, { useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpDown,
  ArrowUpRight,
  Camera,
  ChevronLeft,
  ChevronRight,
  Film,
  Grid2x2,
  Heart,
  Layers,
  LayoutGrid,
  List,
  Play,
  Search,
  SlidersHorizontal,
  Tag,
  X,
} from 'lucide-react';
import type { PortfolioCategory, WorkItem } from '@/types/site';
import { resolveAssetUrl } from '@/lib/studio-db';
import { getImmediateThumb, getProjectSlides } from '@/lib/media';
import { CINEMA_EASE, Reveal, VelocityMarquee } from './MotionPrimitives';
import { SmartMediaThumb } from './SmartMediaThumb';

type GalleryLayoutMode = 'bento' | 'filmstrip' | 'index';

interface PortfolioGridSectionProps {
  roles: string[];
  publishedItems: Array<{ item: WorkItem; globalIndex: number }>;
  activeCategory: 'all' | PortfolioCategory;
  onChangeCategory: (cat: 'all' | PortfolioCategory) => void;
  shortlistedIds: string[];
  onToggleShortlist: (id: string) => void;
  onOpenProject: (
    globalIndex: number,
    mode?: 'media' | 'compare' | 'sheet',
    slideIdx?: number,
  ) => void;
}

const CATEGORY_NOTES: Record<'all' | PortfolioCategory, string> = {
  all: 'Switch between the editorial Bento grid, sprocketed 35mm Filmstrip reel, or Director’s Archive Index. Click any project to open the viewer & contact sheet.',
  photography:
    'Live concert coverage, street portraiture, and editorial series captured with natural tonal depth.',
  videography:
    'Cinematic documentary features, live event films, and narrative visual productions.',
  editing:
    'Rhythmic post-production, DaVinci Resolve color grading, and narrative timeline assembly.',
};

interface BentoCardProps {
  item: WorkItem;
  globalIndex: number;
  orderIndex: number;
  spanClass: string;
  isShortlisted: boolean;
  onToggleShortlist: (id: string) => void;
  onOpenProject: (
    globalIndex: number,
    mode?: 'media' | 'compare' | 'sheet',
    slideIdx?: number,
  ) => void;
}

const BentoProjectCard: React.FC<BentoCardProps> = ({
  item,
  globalIndex,
  orderIndex,
  spanClass,
  isShortlisted,
  onToggleShortlist,
  onOpenProject,
}) => {
  const slides = useMemo(() => getProjectSlides(item), [item]);
  const thumbInfo = getImmediateThumb(item);

  const hasCompare = Boolean(item.beforeSrc && item.afterSrc);
  const isVideo = item.mediaType === 'video' || slides[0]?.type === 'video';
  const gearSummary = (item.breakdown || []).slice(0, 2).join(' · ');

  const cursorTag = isVideo
    ? '▶ PLAY FILM'
    : slides.length > 1
      ? `VIEW ${slides.length} FRAMES`
      : 'OPEN FRAME';

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}px`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}px`);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.68, delay: Math.min(0.28, orderIndex * 0.08), ease: CINEMA_EASE }}
      tabIndex={0}
      role="button"
      data-cursor={cursorTag}
      onClick={() => onOpenProject(globalIndex, 'media')}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onOpenProject(globalIndex, 'media');
        }
      }}
      onPointerMove={handlePointerMove}
      aria-label={`${item.title} — ${item.tag}`}
      className={clsx(
        'spotlight-card group relative cursor-pointer overflow-hidden rounded-[22px] border border-[var(--line)] bg-[var(--bg-elevated)] shadow-[var(--shadow-md)] transition-colors duration-300 hover:border-[var(--accent-line)] hover:shadow-[var(--shadow-lg)]',
        spanClass,
      )}
    >
      <SmartMediaThumb
        src={thumbInfo.thumbUrl}
        vimeoSource={thumbInfo.vimeoSource}
        alt={item.title}
      />

      {/* Top Badges */}
      <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-10 flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-tech rounded-full border border-white/15 bg-[#0a0a0c]/75 px-3 py-1 text-[10px] font-medium tracking-[0.08em] text-[#f5f4f0] uppercase backdrop-blur-md">
            {item.tag}
          </span>
          {item.location && (
            <span className="font-mono-tech hidden rounded-full border border-white/12 bg-[#0a0a0c]/65 px-2.5 py-1 text-[9.5px] tracking-[0.08em] text-[#d4d1ca] uppercase backdrop-blur-md sm:inline-flex">
              {item.location}
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleShortlist(item.id);
            }}
            aria-label={isShortlisted ? 'Remove from Moodboard' : 'Save to Moodboard'}
            title={isShortlisted ? 'Saved to Moodboard' : 'Save to Reference Moodboard'}
            className={clsx(
              'grid h-7 w-7 place-items-center rounded-full border backdrop-blur-md transition-all',
              isShortlisted
                ? 'border-[#e8c07d] bg-[#e8c07d] text-[#0a0a0b]'
                : 'border-white/18 bg-[#0a0a0c]/78 text-white/85 hover:border-[#e8c07d] hover:text-[#e8c07d]',
            )}
          >
            <Heart className={clsx('h-3 w-3', isShortlisted && 'fill-current')} />
          </button>
          {slides.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenProject(globalIndex, 'sheet');
              }}
              title={`Open ${slides.length}-frame Contact Sheet`}
              className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-white/18 bg-[#0a0a0c]/78 px-2.5 py-1 text-[10px] font-medium text-[#f5f4f0] uppercase backdrop-blur-md transition-colors hover:border-[#e8c07d] hover:text-[#e8c07d]"
            >
              <Grid2x2 className="h-3 w-3 text-[#e8c07d]" />
              <span>{slides.length}</span>
            </button>
          )}
          {hasCompare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenProject(globalIndex, 'compare');
              }}
              className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-[#e8c07d]/50 bg-[#0a0a0c]/80 px-2.5 py-1 text-[10px] font-medium text-[#e8c07d] uppercase backdrop-blur-md hover:bg-[#e8c07d] hover:text-[#0a0a0b]"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Before / After</span>
            </button>
          )}
          {item.duration && (
            <span className="font-mono-tech rounded-full border border-white/15 bg-[#0a0a0c]/75 px-2.5 py-1 text-[10px] text-[#f5f4f0] backdrop-blur-md">
              ▶ {item.duration}
            </span>
          )}
        </div>
      </div>

      {isVideo && (
        <span className="pointer-events-none absolute top-[43%] left-1/2 z-10 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/55 bg-[#0a0a0c]/60 text-[#f5f4f0] shadow-xl backdrop-blur-md transition-all duration-300 group-hover:scale-110 group-hover:border-[#e8c07d] group-hover:bg-[#e8c07d] group-hover:text-[#0a0a0b]">
          <Play className="ml-0.5 h-5 w-5 fill-current" />
        </span>
      )}

      {/* Bottom Frosted-Glass Bento Dock */}
      <div className="absolute inset-x-3 bottom-3 z-10 flex flex-col gap-1.5 rounded-2xl border border-white/15 bg-[#0c0c0f]/82 px-4 py-3.5 text-[#f5f4f0] shadow-xl backdrop-blur-xl transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-[#e8c07d]/45">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] font-medium tracking-[0.16em] text-[#e8c07d] uppercase">
            {isVideo ? <Film className="h-3 w-3" /> : <Camera className="h-3 w-3" />}
            <span>
              {item.category}
              {item.year ? ` · ${item.year}` : ''}
            </span>
          </span>
          <span className="font-mono-tech text-[10px] text-white/50">
            {String(orderIndex + 1).padStart(2, '0')}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <h3 className="font-display m-0 truncate text-lg font-bold tracking-tight text-[#f5f4f0] sm:text-xl">
            {item.title}
          </h3>
          <span className="grid h-8.5 w-8.5 shrink-0 place-items-center rounded-full border border-white/20 bg-white/8 text-[#f5f4f0] transition-all duration-300 group-hover:rotate-6 group-hover:border-[#e8c07d] group-hover:bg-[#e8c07d] group-hover:text-[#0a0a0b]">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>

        {item.summary && (
          <p className="m-0 line-clamp-2 text-xs leading-relaxed text-[#d4d1ca]/90">
            {item.summary}
          </p>
        )}

        <div className="mt-1 flex items-center justify-between gap-3 border-t border-white/10 pt-2">
          <span className="truncate text-[11px] text-[#d4d1ca]/85">
            {gearSummary ||
              (slides.length > 1
                ? `Explore ${slides.length} frames & contact sheet`
                : isVideo
                  ? 'Watch film & production notes'
                  : 'Inspect frame & breakdown')}
          </span>

          {slides.length > 1 && (
            <span className="font-mono-tech inline-flex items-center gap-1 text-[10px] text-[#e8c07d]">
              <Layers className="h-3 w-3" />
              {slides.length}
            </span>
          )}
        </div>
      </div>
    </motion.article>
  );
};

export const PortfolioGridSection: React.FC<PortfolioGridSectionProps> = ({
  roles,
  publishedItems,
  activeCategory,
  onChangeCategory,
  shortlistedIds,
  onToggleShortlist,
  onOpenProject,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'curated' | 'frames' | 'alpha'>('curated');
  const [layoutMode, setLayoutMode] = useState<GalleryLayoutMode>('bento');
  const [hoveredIndexRow, setHoveredIndexRow] = useState<number | null>(null);
  const [hoverXY, setHoverXY] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const filmstripRef = useRef<HTMLDivElement | null>(null);

  const marqueeItems = useMemo(() => {
    const base = [
      ...(roles || ['Photography', 'Videography', 'Video Editing']),
      'Color Grading',
      'Concert Coverage',
      'Street Portraiture',
      'Documentary Film',
      'Visual Storytelling',
    ];
    return [...new Set(base.filter(Boolean))];
  }, [roles]);

  const counts = useMemo(() => {
    return {
      all: publishedItems.length,
      photography: publishedItems.filter((x) => x.item.category === 'photography').length,
      videography: publishedItems.filter((x) => x.item.category === 'videography').length,
      editing: publishedItems.filter((x) => x.item.category === 'editing').length,
    };
  }, [publishedItems]);

  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    for (const { item } of publishedItems) {
      if (activeCategory !== 'all' && item.category !== activeCategory) continue;
      if (item.tag?.trim()) tags.add(item.tag.trim());
    }
    return Array.from(tags);
  }, [publishedItems, activeCategory]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = publishedItems.filter(({ item }) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (activeTag && item.tag.trim() !== activeTag) return false;
      if (!q) return true;
      const hay = [
        item.title,
        item.tag,
        item.category,
        item.summary,
        item.location || '',
        ...(item.breakdown || []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });

    if (sortBy === 'frames') {
      return [...base].sort(
        (a, b) => getProjectSlides(b.item).length - getProjectSlides(a.item).length,
      );
    }
    if (sortBy === 'alpha') {
      return [...base].sort((a, b) => a.item.title.localeCompare(b.item.title));
    }
    return base;
  }, [publishedItems, activeCategory, activeTag, searchQuery, sortBy]);

  // Flatten frames for the 35mm Sprocketed Filmstrip Reel view
  const filmstripFrames = useMemo(() => {
    const out: Array<{
      globalIndex: number;
      slideIdx: number;
      projectTitle: string;
      tag: string;
      caption: string;
      thumbSrc: string;
      vimeoSource?: string;
      isVideo: boolean;
    }> = [];

    for (const { item, globalIndex } of filteredItems) {
      const slides = getProjectSlides(item);
      const thumbInfo = getImmediateThumb(item);
      // Take up to 8 signature frames per project so the 35mm reel spans diverse series
      slides.slice(0, 8).forEach((s, slideIdx) => {
        const isVid = s.type === 'video';
        out.push({
          globalIndex,
          slideIdx,
          projectTitle: item.title,
          tag: item.tag,
          caption: s.caption || `${item.title} #${slideIdx + 1}`,
          thumbSrc: isVid ? thumbInfo.thumbUrl : resolveAssetUrl(s.src),
          vimeoSource: isVid ? thumbInfo.vimeoSource : undefined,
          isVideo: isVid,
        });
      });
    }
    return out;
  }, [filteredItems]);

  const spanClasses = useMemo(() => {
    const n = filteredItems.length;
    if (n === 1) {
      return ['col-span-1 sm:col-span-2 lg:col-span-12 min-h-[420px] lg:min-h-[500px]'];
    }
    if (n === 2) {
      return [
        'col-span-1 lg:col-span-6 min-h-[360px] lg:min-h-[430px]',
        'col-span-1 lg:col-span-6 min-h-[360px] lg:min-h-[430px]',
      ];
    }
    if (n === 3) {
      return [
        'col-span-1 sm:col-span-2 lg:col-span-5 min-h-[380px] lg:min-h-[440px]',
        'col-span-1 lg:col-span-3 min-h-[380px] lg:min-h-[440px]',
        'col-span-1 lg:col-span-4 min-h-[380px] lg:min-h-[440px]',
      ];
    }

    let totalUnits = 0;
    const units = filteredItems.map(({ item }) => {
      if (item.size === 'featured') return { cols: 8, rows: 2, u: 4 };
      if (item.size === 'wide') return { cols: 8, rows: 1, u: 2 };
      if (item.size === 'tall') return { cols: 4, rows: 2, u: 2 };
      return { cols: 4, rows: 1, u: 1 };
    });
    for (const u of units) totalUnits += u.u;

    const remainder = totalUnits % 3;
    if (remainder !== 0 && units.length > 0) {
      const missingUnits = 3 - remainder;
      for (let idx = units.length - 1; idx >= 0; idx--) {
        if (units[idx].rows === 1 && units[idx].cols === 4) {
          units[idx].cols = Math.min(12, 4 + missingUnits * 4);
          break;
        }
      }
    }

    return units.map((u) => {
      const colCls =
        u.cols === 12
          ? 'col-span-1 sm:col-span-2 lg:col-span-12'
          : u.cols === 8
            ? 'col-span-1 sm:col-span-2 lg:col-span-8'
            : 'col-span-1 lg:col-span-4';
      const rowCls = u.rows === 2 ? 'lg:row-span-2 min-h-[390px]' : 'min-h-[340px]';
      return `${colCls} ${rowCls}`;
    });
  }, [filteredItems]);

  const filterTabs: Array<{ id: 'all' | PortfolioCategory; label: string; count: number }> = [
    { id: 'all', label: 'All', count: counts.all },
    { id: 'photography', label: 'Photography', count: counts.photography },
    { id: 'videography', label: 'Videography', count: counts.videography },
    ...(counts.editing > 0
      ? [{ id: 'editing' as const, label: 'Editing', count: counts.editing }]
      : []),
  ];

  const scrollFilmstrip = (dir: -1 | 1) => {
    filmstripRef.current?.scrollBy({ left: dir * 520, behavior: 'smooth' });
  };

  return (
    <>
      {/* Scroll-Velocity Kinetic Editorial Marquee */}
      <VelocityMarquee items={marqueeItems} />

      {/* Selected Work Section */}
      <section id="work" className="relative px-[var(--pad)] py-20 sm:py-28">
        <div className="mx-auto w-full max-w-[1400px]">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono-tech m-0 mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.2em] text-[var(--neutral)] uppercase">
                <span className="text-[var(--accent)]">01</span>
                <span>Featured Work</span>
              </p>
              <h2 className="font-display m-0 text-4xl leading-[1.03] font-extrabold tracking-[-0.038em] sm:text-5xl lg:text-6xl">
                Selected{' '}
                <span className="font-serif-editorial font-medium text-[var(--accent)]">
                  Projects
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search Filter */}
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter title, lens, place..."
                  aria-label="Search portfolio projects"
                  className="w-48 rounded-full border border-[var(--line)] bg-[var(--surface)] py-2 pr-8 pl-9 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none sm:w-56"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Category Tabs */}
              <div
                role="tablist"
                aria-label="Filter portfolio by category"
                className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1 shadow-[var(--shadow-md)]"
              >
                {filterTabs.map((tab) => {
                  const active = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onChangeCategory(tab.id)}
                      className={clsx(
                        'inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs transition-all duration-200',
                        active
                          ? 'bg-[var(--text)] font-semibold text-[var(--bg)]'
                          : 'font-medium text-[var(--muted)] hover:text-[var(--text)]',
                      )}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={clsx(
                          'font-mono-tech rounded-full px-1.5 py-0.5 text-[10px]',
                          active
                            ? 'bg-[var(--bg)]/18 text-[var(--bg)]'
                            : 'bg-[var(--text)]/8 text-[var(--muted)]',
                        )}
                      >
                        {String(tab.count).padStart(2, '0')}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 3-Mode Layout Switcher (Bento / 35mm Filmstrip / Director's Index) */}
              <div
                role="group"
                aria-label="Gallery presentation mode"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--accent-line)] bg-[var(--surface)] p-1 shadow-[var(--shadow-md)]"
              >
                {(
                  [
                    ['bento', 'Bento', <LayoutGrid key="b" className="h-3.5 w-3.5" />],
                    ['filmstrip', '35mm Reel', <Film key="f" className="h-3.5 w-3.5" />],
                    ['index', 'Index', <List key="i" className="h-3.5 w-3.5" />],
                  ] as const
                ).map(([id, label, icon]) => {
                  const active = layoutMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setLayoutMode(id)}
                      className={clsx(
                        'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all',
                        active
                          ? 'bg-[var(--accent)] font-semibold text-[#0a0a0b]'
                          : 'text-[var(--muted)] hover:text-[var(--text)]',
                      )}
                    >
                      {icon}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Category Description Bar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
            <p className="m-0 max-w-[70ch] text-sm text-[var(--muted)]">
              {CATEGORY_NOTES[activeCategory]}
            </p>
            <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[var(--accent)] uppercase">
              {layoutMode === 'bento'
                ? 'Click any card to open viewer & contact sheet'
                : layoutMode === 'filmstrip'
                  ? '35mm Kodak 5219 Contact Strip · Click any frame'
                  : 'Director’s Archive · Hover row to preview'}
            </span>
          </div>

          {/* Tag Filter Chips & Sort Controls */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono-tech mr-1 inline-flex items-center gap-1 text-[10px] tracking-[0.14em] text-[var(--muted)] uppercase">
                <Tag className="h-3 w-3 text-[var(--accent)]" />
                <span>Tags:</span>
              </span>
              <button
                type="button"
                onClick={() => setActiveTag(null)}
                className={clsx(
                  'font-mono-tech rounded-full border px-3 py-1 text-[10.5px] tracking-[0.06em] uppercase transition-all',
                  activeTag === null
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--text)]',
                )}
              >
                All Tags
              </button>
              {availableTags.map((tagLabel) => {
                const selected = activeTag === tagLabel;
                return (
                  <button
                    key={tagLabel}
                    type="button"
                    onClick={() => setActiveTag(selected ? null : tagLabel)}
                    className={clsx(
                      'font-mono-tech rounded-full border px-3 py-1 text-[10.5px] tracking-[0.06em] uppercase transition-all',
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--text)]',
                    )}
                  >
                    {tagLabel}
                  </button>
                );
              })}
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1">
              <ArrowUpDown className="h-3 w-3 text-[var(--accent)]" />
              <label htmlFor="portfolio-sort" className="font-mono-tech text-[10px] tracking-[0.12em] text-[var(--muted)] uppercase">
                Sort:
              </label>
              <select
                id="portfolio-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'curated' | 'frames' | 'alpha')}
                aria-label="Sort portfolio projects"
                className="font-mono-tech cursor-pointer bg-transparent text-[11px] font-medium text-[var(--text)] focus:outline-none"
              >
                <option value="curated" className="bg-[#121216] text-[#f5f4f0]">
                  Curated Order
                </option>
                <option value="frames" className="bg-[#121216] text-[#f5f4f0]">
                  Most Frames
                </option>
                <option value="alpha" className="bg-[#121216] text-[#f5f4f0]">
                  Title A–Z
                </option>
              </select>
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-[var(--line-strong)] bg-[var(--surface)] px-6 py-16 text-center">
              <p className="font-display m-0 text-lg font-bold text-[var(--text)]">
                No matching projects found
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTag(null);
                  onChangeCategory('all');
                }}
                className="mt-4 rounded-full border border-[var(--line-strong)] px-5 py-2 text-xs font-semibold tracking-wider uppercase hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Show All Projects
              </button>
            </div>
          ) : layoutMode === 'bento' ? (
            /* MODE 1: 12-Column Smart Bento Grid */
            <AnimatePresence mode="popLayout">
              <motion.div
                key={`bento-${activeCategory}`}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35, ease: CINEMA_EASE }}
                className="grid grid-flow-dense grid-cols-1 gap-5 sm:grid-cols-2 lg:auto-rows-[345px] lg:grid-cols-12"
              >
                {filteredItems.map(({ item, globalIndex }, orderIdx) => (
                  <BentoProjectCard
                    key={item.id || globalIndex}
                    item={item}
                    globalIndex={globalIndex}
                    orderIndex={orderIdx}
                    spanClass={spanClasses[orderIdx] || 'col-span-1 lg:col-span-4 min-h-[340px]'}
                    isShortlisted={shortlistedIds.includes(item.id)}
                    onToggleShortlist={onToggleShortlist}
                    onOpenProject={onOpenProject}
                  />
                ))}
              </motion.div>
            </AnimatePresence>
          ) : layoutMode === 'filmstrip' ? (
            /* MODE 2: Authentic Sprocketed 35mm Cinema Filmstrip Reel */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech text-xs tracking-[0.18em] text-[var(--accent)] uppercase">
                  URI.VISUALS VISION3 500T · {filmstripFrames.length} NEGATIVE FRAMES
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => scrollFilmstrip(-1)}
                    aria-label="Scroll filmstrip left"
                    className="grid h-9 w-9 place-items-center rounded-full border border-[var(--line-strong)] bg-[var(--surface)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollFilmstrip(1)}
                    aria-label="Scroll filmstrip right"
                    className="grid h-9 w-9 place-items-center rounded-full border border-[var(--line-strong)] bg-[var(--surface)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/14 bg-[#070709] shadow-2xl">
                {/* Top Sprocket Perforations */}
                <div className="flex items-center gap-4 overflow-hidden border-b border-white/10 bg-[#0d0d10] px-4 py-2.5">
                  {Array.from({ length: 36 }).map((_, i) => (
                    <span
                      key={i}
                      className="h-3 w-4.5 shrink-0 rounded-[3px] border border-white/15 bg-[#050507]"
                    />
                  ))}
                </div>

                {/* Horizontal Film Frames */}
                <div
                  ref={filmstripRef}
                  className="flex gap-5 overflow-x-auto px-6 py-5 scroll-smooth"
                >
                  {filmstripFrames.map((fr, idx) => (
                    <button
                      key={`${fr.globalIndex}-${fr.slideIdx}-${idx}`}
                      type="button"
                      data-cursor="INSPECT NEGATIVE"
                      onClick={() => onOpenProject(fr.globalIndex, 'media', fr.slideIdx)}
                      className="group flex w-72 shrink-0 flex-col text-left sm:w-84"
                    >
                      <div className="font-mono-tech mb-1.5 flex items-center justify-between text-[10px] tracking-[0.18em] text-[#e8c07d]/85">
                        <span>▷ {String(idx + 1).padStart(2, '0')}A</span>
                        <span className="truncate max-w-[180px] text-white/45 uppercase">
                          {fr.projectTitle}
                        </span>
                      </div>
                      <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg border border-white/15 bg-black">
                        <SmartMediaThumb
                          src={fr.thumbSrc}
                          vimeoSource={fr.vimeoSource}
                          alt={fr.caption}
                        />
                        {fr.isVideo && (
                          <span className="absolute inset-0 m-auto grid h-11 w-11 place-items-center rounded-full bg-black/65 text-[#e8c07d] backdrop-blur-sm">
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          </span>
                        )}
                      </div>
                      <div className="font-mono-tech mt-1.5 flex items-center justify-between text-[10px] text-[#a1a09a]">
                        <span className="truncate">{fr.caption}</span>
                        <span className="text-[#e8c07d] opacity-0 transition-opacity group-hover:opacity-100">
                          OPEN ↗
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Bottom Sprocket Perforations */}
                <div className="flex items-center gap-4 overflow-hidden border-t border-white/10 bg-[#0d0d10] px-4 py-2.5">
                  {Array.from({ length: 36 }).map((_, i) => (
                    <span
                      key={i}
                      className="h-3 w-4.5 shrink-0 rounded-[3px] border border-white/15 bg-[#050507]"
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* MODE 3: Director's Editorial Hover-Preview Archive Index */
            <div
              onPointerMove={(e) => setHoverXY({ x: e.clientX, y: e.clientY })}
              onPointerLeave={() => setHoveredIndexRow(null)}
              className="relative divide-y divide-[var(--line)] overflow-hidden rounded-[22px] border border-[var(--line)] bg-[var(--surface)]"
            >
              {filteredItems.map(({ item, globalIndex }, idx) => {
                const slides = getProjectSlides(item);
                const gear = (item.breakdown || [])[0] || item.tag;
                const active = hoveredIndexRow === idx;
                return (
                  <div
                    key={item.id || idx}
                    role="button"
                    tabIndex={0}
                    data-cursor="OPEN ARCHIVE"
                    onPointerEnter={() => setHoveredIndexRow(idx)}
                    onClick={() => onOpenProject(globalIndex, 'media')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenProject(globalIndex, 'media');
                      }
                    }}
                    className="group grid cursor-pointer grid-cols-12 items-center gap-4 px-6 py-5 transition-colors hover:bg-[var(--accent-soft)]"
                  >
                    <span className="font-mono-tech col-span-2 text-xs text-[var(--accent)] sm:col-span-1">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="col-span-10 sm:col-span-5">
                      <h3 className="font-display m-0 text-lg font-bold transition-transform duration-300 group-hover:translate-x-1.5 sm:text-xl">
                        {item.title}
                      </h3>
                      <p className="m-0 text-xs text-[var(--muted)] sm:hidden">
                        {item.category} · {slides.length} files
                      </p>
                    </div>
                    <span className="font-mono-tech hidden text-xs text-[var(--neutral)] uppercase sm:col-span-2 sm:block">
                      {item.category}
                    </span>
                    <span className="hidden truncate text-xs text-[var(--muted)] sm:col-span-2 sm:block">
                      {gear}
                    </span>
                    <div className="col-span-12 hidden items-center justify-end gap-3 sm:col-span-2 sm:flex">
                      <span className="font-mono-tech rounded-full border border-[var(--line)] px-2.5 py-0.5 text-[10.5px] text-[var(--neutral)]">
                        {slides.length > 1 ? `${slides.length} frames` : 'Film'}
                      </span>
                      <ArrowUpRight
                        className={clsx(
                          'h-4 w-4 transition-transform',
                          active && 'translate-x-0.5 -translate-y-0.5 text-[var(--accent)]',
                        )}
                      />
                    </div>
                  </div>
                );
              })}

              {/* Floating Cursor-Tracking Preview Window */}
              {hoveredIndexRow !== null && filteredItems[hoveredIndexRow] && (
                <div
                  aria-hidden="true"
                  style={{
                    left: `${Math.min(window.innerWidth - 320, hoverXY.x + 26)}px`,
                    top: `${Math.max(90, Math.min(window.innerHeight - 240, hoverXY.y - 110))}px`,
                  }}
                  className="pointer-events-none fixed z-[100] hidden h-48 w-72 overflow-hidden rounded-2xl border border-[#e8c07d]/60 bg-black shadow-2xl lg:block"
                >
                  <SmartMediaThumb
                    src={getImmediateThumb(filteredItems[hoveredIndexRow].item).thumbUrl}
                    vimeoSource={getImmediateThumb(filteredItems[hoveredIndexRow].item).vimeoSource}
                    alt=""
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
};
