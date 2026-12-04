import React, { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  Grid2x2,
  Image as ImageIcon,
  Keyboard,
  Link2,
  Maximize2,
  Minimize2,
  MoveHorizontal,
  Pause,
  Play,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { GallerySlide, WorkItem } from '@/types/site';
import { resolveAssetUrl } from '@/lib/studio-db';
import {
  buildVideoEmbedUrl,
  fetchVimeoMeta,
  getProjectSlides,
  parseVimeo,
  parseYouTube,
  VIDEO_PLACEHOLDER,
} from '@/lib/media';
import { SmartMediaThumb } from './SmartMediaThumb';

export type LightboxViewMode = 'media' | 'sheet' | 'compare';

interface LightboxModalProps {
  items: Array<{ item: WorkItem; globalIndex: number }>;
  activeGlobalIndex: number | null;
  initialMode: LightboxViewMode;
  initialSlideIndex?: number;
  onClose: () => void;
  onSelectGlobalIndex: (globalIndex: number) => void;
  onInquireCategory: (category: string) => void;
}

const LiveFrameHistogram: React.FC<{ imageSrc: string }> = ({ imageSrc }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dims, setDims] = useState<{ w: number; h: number; ev: string } | null>(null);

  useEffect(() => {
    if (!imageSrc) return;
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const w = img.naturalWidth || 0;
      const h = img.naturalHeight || 0;

      const sampleW = 96;
      const sampleH = 64;
      const off = document.createElement('canvas');
      off.width = sampleW;
      off.height = sampleH;
      const octx = off.getContext('2d');
      if (!octx) return;

      try {
        octx.drawImage(img, 0, 0, sampleW, sampleH);
        const data = octx.getImageData(0, 0, sampleW, sampleH).data;
        const bins = 48;
        const rHist = new Array<number>(bins).fill(0);
        const gHist = new Array<number>(bins).fill(0);
        const bHist = new Array<number>(bins).fill(0);
        const lHist = new Array<number>(bins).fill(0);
        let lumSum = 0;
        const totalPx = sampleW * sampleH;

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          lumSum += lum;
          rHist[Math.min(bins - 1, Math.floor((r / 256) * bins))]++;
          gHist[Math.min(bins - 1, Math.floor((g / 256) * bins))]++;
          bHist[Math.min(bins - 1, Math.floor((b / 256) * bins))]++;
          lHist[Math.min(bins - 1, Math.floor((lum / 256) * bins))]++;
        }

        const avgIre = Math.round((lumSum / Math.max(1, totalPx) / 255) * 100);
        setDims({ w, h, ev: `${avgIre} IRE` });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const cw = canvas.width;
        const ch = canvas.height;
        ctx.clearRect(0, 0, cw, ch);

        // Subtle IRE gridlines
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        for (const pct of [0.25, 0.5, 0.75]) {
          ctx.beginPath();
          ctx.moveTo(cw * pct, 0);
          ctx.lineTo(cw * pct, ch);
          ctx.stroke();
        }

        const maxVal = Math.max(1, ...rHist, ...gHist, ...bHist, ...lHist);

        const drawChannel = (hist: number[], stroke: string, fill: string) => {
          ctx.beginPath();
          ctx.moveTo(0, ch);
          for (let i = 0; i < bins; i++) {
            const x = (i / (bins - 1)) * cw;
            const norm = Math.pow(hist[i] / maxVal, 0.68);
            const y = ch - norm * (ch - 6);
            ctx.lineTo(x, y);
          }
          ctx.lineTo(cw, ch);
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();

          ctx.beginPath();
          for (let i = 0; i < bins; i++) {
            const x = (i / (bins - 1)) * cw;
            const norm = Math.pow(hist[i] / maxVal, 0.68);
            const y = ch - norm * (ch - 6);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        };

        drawChannel(rHist, 'rgba(248,113,113,0.75)', 'rgba(248,113,113,0.14)');
        drawChannel(gHist, 'rgba(74,222,128,0.72)', 'rgba(74,222,128,0.12)');
        drawChannel(bHist, 'rgba(96,165,250,0.78)', 'rgba(96,165,250,0.14)');
        drawChannel(lHist, 'rgba(232,192,125,0.95)', 'rgba(232,192,125,0.16)');
      } catch {
        setDims({ w, h, ev: 'RAW' });
      }
    };
    img.src = imageSrc;
    return () => {
      cancelled = true;
    };
  }, [imageSrc]);

  return (
    <div className="rounded-2xl border border-white/10 bg-[#0b0b0e] p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-[#e8c07d] uppercase">
          <Activity className="h-3 w-3" />
          <span>RGB / Luma Scope</span>
        </span>
        {dims && dims.w > 0 && (
          <span className="font-mono-tech text-[10px] text-[#9f9c95]">
            {dims.w}×{dims.h} · {dims.ev}
          </span>
        )}
      </div>
      <canvas
        ref={canvasRef}
        width={280}
        height={64}
        className="block h-16 w-full rounded-lg bg-[#070709]"
      />
      <div className="font-mono-tech mt-1.5 flex justify-between text-[9px] tracking-[0.12em] text-[#6f6d68] uppercase">
        <span>Shadows</span>
        <span>Midtones</span>
        <span>Highlights</span>
      </div>
    </div>
  );
};

const StageSlideRenderer: React.FC<{
  slide: GallerySlide;
  title: string;
  cinemaExpanded: boolean;
  zoomed: boolean;
  onToggleZoom: () => void;
}> = ({ slide, title, cinemaExpanded, zoomed, onToggleZoom }) => {
  const [embedRatio, setEmbedRatio] = useState<number>(() => {
    const emb = buildVideoEmbedUrl(slide.src);
    return emb?.defaultRatio || 16 / 9;
  });
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  useEffect(() => {
    let active = true;
    const emb = buildVideoEmbedUrl(slide.src);
    setEmbedRatio(emb?.defaultRatio || 16 / 9);
    if (slide.type === 'video' && parseVimeo(slide.src)) {
      fetchVimeoMeta(slide.src).then((meta) => {
        if (active && meta?.ratio) setEmbedRatio(meta.ratio);
      });
    }
    return () => {
      active = false;
    };
  }, [slide]);

  const maxH = cinemaExpanded ? '84vh' : '74vh';
  const resolved = resolveAssetUrl(slide.src);

  if (slide.type === 'video') {
    const embed = buildVideoEmbedUrl(slide.src);
    if (embed) {
      return (
        <div
          className="w-full overflow-hidden rounded-2xl border border-white/12 bg-black shadow-2xl"
          style={{
            maxWidth: `calc(${maxH} * ${embedRatio.toFixed(5)})`,
            aspectRatio: `${embedRatio}`,
          }}
        >
          <iframe
            src={embed.embedUrl}
            title={title}
            allow="autoplay; fullscreen; picture-in-picture; clipboard-write; encrypted-media; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="block h-full w-full border-0 bg-black"
          />
        </div>
      );
    }

    const isMov = /\.mov(\?.*)?$/i.test(slide.src);
    if (isMov) {
      return (
        <video
          poster={resolveAssetUrl(slide.poster)}
          controls
          autoPlay
          playsInline
          style={{ maxHeight: maxH }}
          className="w-full max-w-full rounded-2xl border border-white/12 bg-black shadow-2xl"
        >
          <source src={resolved} type="video/mp4" />
          <source src={resolved} type="video/quicktime" />
        </video>
      );
    }

    return (
      <video
        src={resolved}
        poster={resolveAssetUrl(slide.poster)}
        controls
        autoPlay
        playsInline
        style={{ maxHeight: maxH }}
        className="w-full max-w-full rounded-2xl border border-white/12 bg-black shadow-2xl"
      />
    );
  }

  return (
    <div
      data-cursor={zoomed ? 'CLICK TO RESET' : '2.4× LOUPE ZOOM'}
      onClick={onToggleZoom}
      onPointerMove={(e) => {
        if (!zoomed) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setZoomOrigin({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
          });
        }
      }}
      className={clsx(
        'overflow-hidden rounded-2xl border border-white/14 shadow-2xl',
        zoomed ? 'cursor-zoom-out' : 'cursor-zoom-in',
      )}
    >
      <img
        src={resolved}
        alt={slide.caption || title}
        decoding="async"
        style={{
          maxHeight: maxH,
          transformOrigin: `${zoomOrigin.x.toFixed(1)}% ${zoomOrigin.y.toFixed(1)}%`,
          transform: zoomed ? 'scale(2.35)' : 'scale(1)',
        }}
        className="block h-auto w-auto max-w-full object-contain transition-transform duration-200 ease-out"
      />
    </div>
  );
};

export const LightboxModal: React.FC<LightboxModalProps> = ({
  items,
  activeGlobalIndex,
  initialMode,
  initialSlideIndex = 0,
  onClose,
  onSelectGlobalIndex,
  onInquireCategory,
}) => {
  const [slideIdx, setSlideIdx] = useState<number>(initialSlideIndex);
  const [mode, setMode] = useState<LightboxViewMode>(initialMode);
  const [cinemaExpanded, setCinemaExpanded] = useState<boolean>(false);
  const [zoomed, setZoomed] = useState<boolean>(false);
  const [autoplay, setAutoplay] = useState<boolean>(false);
  const [comparePct, setComparePct] = useState<number>(50);
  const [linkCopied, setLinkCopied] = useState<boolean>(false);
  const touchStartX = useRef<number | null>(null);
  const activeThumbRef = useRef<HTMLButtonElement | null>(null);

  const activePos = useMemo(
    () => items.findIndex((x) => x.globalIndex === activeGlobalIndex),
    [items, activeGlobalIndex],
  );
  const entry = activePos >= 0 ? items[activePos] : null;
  const item = entry?.item || null;
  const slides = useMemo(() => (item ? getProjectSlides(item) : []), [item]);
  const hasCompare = Boolean(item?.beforeSrc && item?.afterSrc);

  useEffect(() => {
    setSlideIdx(
      initialSlideIndex >= 0 && initialSlideIndex < slides.length ? initialSlideIndex : 0,
    );
    if (initialMode === 'compare' && !hasCompare) {
      setMode('media');
    } else if (initialMode === 'sheet' && slides.length <= 1) {
      setMode('media');
    } else {
      setMode(initialMode);
    }
    setZoomed(false);
    setAutoplay(false);
    setComparePct(50);
  }, [activeGlobalIndex, initialMode, initialSlideIndex, hasCompare, slides.length]);

  useEffect(() => {
    setZoomed(false);
  }, [slideIdx]);

  useEffect(() => {
    if (!autoplay || slides.length <= 1 || mode !== 'media') return;
    const id = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 3200);
    return () => clearInterval(id);
  }, [autoplay, slides.length, mode]);

  useEffect(() => {
    if (activeGlobalIndex === null) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeGlobalIndex]);

  useEffect(() => {
    activeThumbRef.current?.scrollIntoView({
      block: 'nearest',
      inline: 'center',
      behavior: 'smooth',
    });
  }, [slideIdx]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (url.searchParams.has('preview')) return;
    if (item) {
      url.searchParams.set('project', item.id);
      if (slideIdx > 0) url.searchParams.set('frame', String(slideIdx + 1));
      else url.searchParams.delete('frame');
      window.history.replaceState({}, '', url.toString());
    }
  }, [item, slideIdx]);

  const stepSlide = (delta: number) => {
    if (slides.length <= 1) return;
    setMode('media');
    setSlideIdx((prev) => (prev + delta + slides.length) % slides.length);
  };

  const stepProject = (delta: number) => {
    if (items.length <= 1 || activePos < 0) return;
    const nextPos = (activePos + delta + items.length) % items.length;
    onSelectGlobalIndex(items[nextPos].globalIndex);
  };

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (zoomed) setZoomed(false);
        else if (cinemaExpanded) setCinemaExpanded(false);
        else onClose();
      } else if (e.key === 'ArrowLeft') {
        stepSlide(-1);
      } else if (e.key === 'ArrowRight') {
        stepSlide(1);
      } else if (e.key === '[') {
        stepProject(-1);
      } else if (e.key === ']') {
        stepProject(1);
      } else if (e.key === 'g' || e.key === 'G') {
        if (slides.length > 1) setMode((m) => (m === 'sheet' ? 'media' : 'sheet'));
      } else if (e.key === 'f' || e.key === 'F') {
        setCinemaExpanded((v) => !v);
      } else if (e.key === 'z' || e.key === 'Z') {
        setZoomed((v) => !v);
      } else if (e.key === ' ' && slides.length > 1 && mode === 'media') {
        e.preventDefault();
        setAutoplay((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, slides.length, cinemaExpanded, zoomed, mode, activePos, items]);

  if (!item) return null;

  const safeSlideIdx = Math.min(Math.max(0, slideIdx), Math.max(0, slides.length - 1));
  const currentSlide = slides[safeSlideIdx];
  const canZoom = mode === 'media' && currentSlide?.type === 'image';

  const copyShareLink = async () => {
    try {
      const shareUrl = new URL(window.location.origin + window.location.pathname);
      shareUrl.searchParams.set('project', item.id);
      if (safeSlideIdx > 0) shareUrl.searchParams.set('frame', String(safeSlideIdx + 1));
      await navigator.clipboard.writeText(shareUrl.toString());
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const getSlideThumbProps = (s: GallerySlide) => {
    if (s.type === 'video') {
      if (s.poster || item.poster) {
        return { src: resolveAssetUrl(s.poster || item.poster) };
      }
      const yt = parseYouTube(s.src);
      if (yt) return { src: `https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg` };
      if (parseVimeo(s.src)) return { src: VIDEO_PLACEHOLDER, vimeoSource: s.src };
      return { src: VIDEO_PLACEHOLDER };
    }
    return { src: resolveAssetUrl(s.src) };
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Project viewer: ${item.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[130] flex flex-col overflow-y-auto bg-[#070709]/96 px-[var(--pad)] pt-4 pb-8 text-[#f5f4f0] backdrop-blur-2xl"
    >
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-mono-tech text-xs tracking-[0.15em] text-[#d4d1ca] uppercase">
            {String(activePos + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')} —{' '}
            {item.category}
            {slides.length > 1 ? ` · ${slides.length} Frames` : ''}
          </span>

          {items.length > 1 && (
            <div className="ml-1 inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/5 p-0.5">
              <button
                type="button"
                onClick={() => stepProject(-1)}
                title="Previous project ([)"
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] text-[#d4d1ca] transition-colors hover:bg-white/12 hover:text-white"
              >
                <ArrowLeft className="h-3 w-3" />
                <span className="hidden sm:inline">Prev Project</span>
              </button>
              <button
                type="button"
                onClick={() => stepProject(1)}
                title="Next project (])"
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] text-[#d4d1ca] transition-colors hover:bg-white/12 hover:text-white"
              >
                <span className="hidden sm:inline">Next Project</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {(slides.length > 1 || hasCompare) && (
            <div
              role="group"
              aria-label="Viewer mode"
              className="inline-flex items-center gap-1 rounded-full border border-white/14 bg-white/5 p-1"
            >
              <button
                type="button"
                onClick={() => setMode('media')}
                className={clsx(
                  'font-mono-tech inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] tracking-[0.08em] uppercase transition-colors',
                  mode === 'media'
                    ? 'bg-[#f5f4f0] font-semibold text-[#0a0a0b]'
                    : 'text-[#a1a09a] hover:text-white',
                )}
              >
                {item.mediaType === 'video' ? (
                  <Film className="h-3 w-3" />
                ) : (
                  <ImageIcon className="h-3 w-3" />
                )}
                <span>Stage</span>
              </button>

              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={() => setMode('sheet')}
                  title="Contact Sheet Grid (G)"
                  className={clsx(
                    'font-mono-tech inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] tracking-[0.08em] uppercase transition-colors',
                    mode === 'sheet'
                      ? 'bg-[#e8c07d] font-semibold text-[#0a0a0b]'
                      : 'text-[#a1a09a] hover:text-white',
                  )}
                >
                  <Grid2x2 className="h-3 w-3" />
                  <span>Contact Sheet ({slides.length})</span>
                </button>
              )}

              {hasCompare && (
                <button
                  type="button"
                  onClick={() => setMode('compare')}
                  className={clsx(
                    'font-mono-tech inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] tracking-[0.08em] uppercase transition-colors',
                    mode === 'compare'
                      ? 'bg-[#e8c07d] font-semibold text-[#0a0a0b]'
                      : 'text-[#a1a09a] hover:text-white',
                  )}
                >
                  <MoveHorizontal className="h-3 w-3" />
                  <span>Grade</span>
                </button>
              )}
            </div>
          )}

          {/* Autoplay Slideshow */}
          {slides.length > 1 && mode === 'media' && (
            <button
              type="button"
              onClick={() => setAutoplay((v) => !v)}
              aria-label={autoplay ? 'Pause Slideshow' : 'Play Slideshow'}
              title="Autoplay Slideshow (Space)"
              className={clsx(
                'font-mono-tech inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] tracking-[0.08em] uppercase transition-colors',
                autoplay
                  ? 'border-[#e8c07d] bg-[#e8c07d] font-bold text-[#0a0a0b]'
                  : 'border-white/16 bg-white/6 text-white hover:border-[#e8c07d]',
              )}
            >
              {autoplay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span className="hidden md:inline">{autoplay ? 'Pause' : 'Slideshow'}</span>
            </button>
          )}

          {/* 2.4x Optical Zoom Loupe */}
          {canZoom && (
            <button
              type="button"
              onClick={() => setZoomed((v) => !v)}
              aria-label={zoomed ? 'Exit 2.4x Optical Loupe' : 'Enable 2.4x Optical Loupe'}
              title="Toggle 2.4x Optical Loupe (Z)"
              className={clsx(
                'font-mono-tech hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] tracking-[0.08em] uppercase transition-colors sm:inline-flex',
                zoomed
                  ? 'border-[#e8c07d] bg-[#e8c07d] font-bold text-[#0a0a0b]'
                  : 'border-white/16 bg-white/6 text-white hover:border-[#e8c07d]',
              )}
            >
              {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
              <span>2.4×</span>
            </button>
          )}

          {/* Download Frame */}
          {canZoom && currentSlide?.src && (
            <a
              href={resolveAssetUrl(currentSlide.src)}
              download={`${item.id}-${String(safeSlideIdx + 1).padStart(2, '0')}.webp`}
              title="Save full-resolution WebP frame"
              className="hidden items-center justify-center rounded-full border border-white/16 bg-white/6 p-2 text-white transition-colors hover:border-[#e8c07d] hover:text-[#e8c07d] sm:inline-flex"
            >
              <Download className="h-3.5 w-3.5" />
            </a>
          )}

          {/* Share Link */}
          <button
            type="button"
            onClick={copyShareLink}
            title="Copy direct link to this project & frame"
            className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-white/16 bg-white/6 px-3 py-1.5 text-[10.5px] tracking-[0.08em] uppercase transition-colors hover:border-[#e8c07d] hover:text-[#e8c07d]"
          >
            {linkCopied ? (
              <Check className="h-3.5 w-3.5 text-[#4ade80]" />
            ) : (
              <Link2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{linkCopied ? 'Copied' : 'Share'}</span>
          </button>

          {/* Cinema Focus Expand */}
          <button
            type="button"
            onClick={() => setCinemaExpanded((v) => !v)}
            title="Toggle Full Cinema Focus (F)"
            className="hidden items-center gap-1.5 rounded-full border border-white/16 bg-white/6 px-3 py-1.5 text-[10.5px] font-medium tracking-[0.08em] uppercase transition-colors hover:border-white/40 hover:bg-white/14 lg:inline-flex"
          >
            {cinemaExpanded ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                <span>Info</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span>Theater</span>
              </>
            )}
          </button>

          {/* Close */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close project viewer"
            className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-white/22 bg-white/8 px-4 py-1.5 text-[11px] tracking-[0.12em] uppercase transition-colors hover:border-white hover:bg-white hover:text-[#0a0a0b]"
          >
            <span>Close</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Body */}
      <div
        className={clsx(
          'mx-auto my-auto grid w-full max-w-[1440px] flex-1 items-center gap-6 py-5',
          cinemaExpanded || mode === 'sheet'
            ? 'grid-cols-1'
            : 'grid-cols-1 lg:grid-cols-12 lg:gap-9',
        )}
      >
        <div
          className={clsx(
            'min-w-0 w-full',
            !cinemaExpanded && mode !== 'sheet' && 'lg:col-span-8',
          )}
        >
          {mode === 'sheet' ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono-tech text-[10.5px] tracking-[0.18em] text-[#e8c07d] uppercase">
                    Editorial Contact Sheet · {slides.length} Frames
                  </span>
                  <h3 className="font-display m-0 text-xl font-bold">{item.title}</h3>
                </div>
                <span className="font-mono-tech text-[11px] text-[#a1a09a]">
                  Click any frame to inspect full-resolution
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {slides.map((s, idx) => {
                  const active = idx === safeSlideIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSlideIdx(idx);
                        setMode('media');
                      }}
                      className={clsx(
                        'group relative flex flex-col overflow-hidden rounded-xl border bg-[#131317] text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#e8c07d]',
                        active ? 'border-[#e8c07d] ring-1 ring-[#e8c07d]/50' : 'border-white/12',
                      )}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        <SmartMediaThumb
                          {...getSlideThumbProps(s)}
                          alt={s.caption || `${item.title} frame ${idx + 1}`}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 px-2.5 py-2">
                        <span className="font-mono-tech text-[10px] text-[#e8c07d]">
                          FIG. {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="font-mono-tech truncate text-[10px] text-[#a1a09a]">
                          {s.caption || `Frame ${idx + 1}`}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : mode === 'compare' && hasCompare ? (
            <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-white/18 bg-[#0d0d10] shadow-2xl select-none">
              <img
                src={resolveAssetUrl(item.afterSrc)}
                alt="Final color grade"
                className="block max-h-[72vh] w-full object-cover"
              />
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - comparePct}% 0 0)` }}
              >
                <img
                  src={resolveAssetUrl(item.beforeSrc)}
                  alt="Raw log footage"
                  className="block h-full w-full object-cover"
                />
              </div>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-10 w-[2px] -translate-x-1/2 bg-[#e8c07d] shadow-lg"
                style={{ left: `${comparePct}%` }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 z-10 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-[#e8c07d] bg-[#0c0c0f]/90 text-white shadow-xl backdrop-blur-md"
                style={{ left: `${comparePct}%` }}
              >
                <MoveHorizontal className="h-4 w-4" />
              </span>
              <span className="font-mono-tech pointer-events-none absolute bottom-3.5 left-3.5 z-10 rounded-full border border-white/16 bg-[#0a0a0c]/82 px-3 py-1 text-[10px] tracking-[0.12em] text-[#d4d1ca] uppercase backdrop-blur-md">
                Before · Raw / Log
              </span>
              <span className="font-mono-tech pointer-events-none absolute right-3.5 bottom-3.5 z-10 rounded-full border border-[#e8c07d]/45 bg-[#0a0a0c]/82 px-3 py-1 text-[10px] tracking-[0.12em] text-[#e8c07d] uppercase backdrop-blur-md">
                After · Final Grade
              </span>
              <input
                type="range"
                min={4}
                max={96}
                value={comparePct}
                onChange={(e) => setComparePct(Number(e.target.value))}
                aria-label="Drag to compare before and after color grade"
                className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
              />
            </div>
          ) : (
            <div className="flex w-full flex-col items-center gap-3.5">
              <div
                onTouchStart={(e) => {
                  touchStartX.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                  if (touchStartX.current === null) return;
                  const dx =
                    (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
                  if (Math.abs(dx) > 40) stepSlide(dx < 0 ? 1 : -1);
                  touchStartX.current = null;
                }}
                className={clsx(
                  'relative flex w-full items-center justify-center',
                  slides.length > 1 && 'sm:px-13',
                )}
              >
                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => stepSlide(-1)}
                    aria-label="Previous frame"
                    className="absolute top-1/2 left-1 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/22 bg-[#0a0a0c]/80 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white hover:text-[#0a0a0b] sm:left-0"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}

                {currentSlide && (
                  <div
                    className={clsx(
                      'relative flex items-center justify-center',
                      currentSlide.type === 'video' && 'w-full',
                    )}
                  >
                    <StageSlideRenderer
                      slide={currentSlide}
                      title={item.title}
                      cinemaExpanded={cinemaExpanded}
                      zoomed={zoomed}
                      onToggleZoom={() => setZoomed((v) => !v)}
                    />
                    {slides.length > 1 && (
                      <span className="font-mono-tech pointer-events-none absolute top-3 right-3 z-10 rounded-full border border-white/18 bg-[#0a0a0c]/80 px-3 py-1 text-[10.5px] tracking-[0.1em] text-[#f5f4f0] backdrop-blur-md">
                        {safeSlideIdx + 1} / {slides.length}
                      </span>
                    )}
                  </div>
                )}

                {slides.length > 1 && (
                  <button
                    type="button"
                    onClick={() => stepSlide(1)}
                    aria-label="Next frame"
                    className="absolute top-1/2 right-1 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/22 bg-[#0a0a0c]/80 text-white backdrop-blur-md transition-all hover:scale-105 hover:bg-white hover:text-[#0a0a0b] sm:right-0"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
              </div>

              {slides.length > 1 && (
                <>
                  <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#d4d1ca]">
                    {currentSlide?.caption && (
                      <span className="font-mono-tech rounded-full border border-white/12 bg-white/5 px-3 py-1 text-[10.5px] tracking-[0.1em] uppercase">
                        Frame {String(safeSlideIdx + 1).padStart(2, '0')} · {currentSlide.caption}
                      </span>
                    )}
                    <span className="font-mono-tech hidden text-[10px] text-[#8c8a84] sm:inline">
                      ← / → Frame · Z 2.4× Loupe · Space Slideshow · G Contact Sheet
                    </span>
                  </div>

                  <div className="flex max-w-full gap-2 overflow-x-auto px-1 py-1.5">
                    {slides.map((s, idx) => {
                      const active = idx === safeSlideIdx;
                      return (
                        <button
                          key={idx}
                          ref={active ? activeThumbRef : null}
                          type="button"
                          onClick={() => setSlideIdx(idx)}
                          aria-label={`Select frame ${idx + 1}`}
                          className={clsx(
                            'h-12 w-16 shrink-0 overflow-hidden rounded-lg border-[1.5px] transition-all duration-200',
                            active
                              ? '-translate-y-0.5 border-[#e8c07d] opacity-100'
                              : 'border-white/14 opacity-50 hover:opacity-85',
                          )}
                        >
                          <SmartMediaThumb
                            {...getSlideThumbProps(s)}
                            alt={`Thumbnail ${idx + 1}`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right Editorial Metadata Panel */}
        {!cinemaExpanded && mode !== 'sheet' && (
          <aside className="flex flex-col gap-4 rounded-[22px] border border-white/12 bg-[#141418]/92 p-6 shadow-2xl lg:col-span-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-tech text-[10.5px] font-medium tracking-[0.18em] text-[#e8c07d] uppercase">
                {item.tag}
              </span>
              {(item.location || item.year) && (
                <span className="font-mono-tech text-[10.5px] text-[#8c8a84] uppercase">
                  {[item.location, item.year].filter(Boolean).join(' · ')}
                </span>
              )}
            </div>

            <h2 className="font-display m-0 text-2xl leading-tight font-bold tracking-tight text-white sm:text-3xl">
              {item.title}
            </h2>

            {item.summary && (
              <p className="m-0 text-sm leading-relaxed text-[#d4d1ca]">{item.summary}</p>
            )}

            {slides.length > 1 && (
              <button
                type="button"
                onClick={() => setMode('sheet')}
                className="font-mono-tech inline-flex items-center justify-center gap-2 rounded-xl border border-[#e8c07d]/35 bg-[#e8c07d]/10 px-4 py-2.5 text-[11px] font-medium tracking-[0.1em] text-[#e8c07d] uppercase transition-colors hover:bg-[#e8c07d] hover:text-[#0a0a0b]"
              >
                <Grid2x2 className="h-3.5 w-3.5" />
                <span>View All {slides.length} Frames in Contact Sheet</span>
              </button>
            )}

            {currentSlide?.type === 'image' && (
              <LiveFrameHistogram imageSrc={resolveAssetUrl(currentSlide.src)} />
            )}

            {(item.breakdown || []).length > 0 && (
              <div className="border-t border-white/10 pt-4">
                <span className="font-mono-tech mb-2.5 block text-[10px] tracking-[0.18em] text-[#8c8a84] uppercase">
                  Camera, Optics &amp; Production Specs
                </span>
                <ul className="m-0 grid list-none gap-2 p-0">
                  {item.breakdown.map((line, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-[13px] text-[#d4d1ca]">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#e8c07d]" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2.5">
              <div className="font-mono-tech flex flex-wrap items-center gap-x-3 gap-y-1 text-[9.5px] tracking-[0.08em] text-[#8c8a84] uppercase">
                <span className="inline-flex items-center gap-1 text-[#d4d1ca]">
                  <Keyboard className="h-3 w-3 text-[#e8c07d]" /> Keys:
                </span>
                {slides.length > 1 && <span>←/→ Frame</span>}
                <span>[/] Project</span>
                {slides.length > 1 && <span>G Sheet</span>}
                {currentSlide?.type === 'image' && <span>Z Loupe</span>}
                <span>F Theater</span>
                <span>Esc Close</span>
              </div>
            </div>

            <div className="mt-2 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInquireCategory(item.category);
                }}
                className="inline-flex w-full items-center justify-between gap-3 rounded-full border border-white/22 bg-white/5 px-5 py-3.5 text-xs font-semibold tracking-[0.08em] text-white uppercase transition-all hover:border-[#e8c07d] hover:bg-[#e8c07d] hover:text-[#0a0a0b]"
              >
                <span>Inquire About Similar Project</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
};
