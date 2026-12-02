import React, { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { motion, useInView, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ArrowUpRight, Clock, FileText, Film, Layers, Play } from 'lucide-react';
import type { SiteData, WorkItem } from '@/types/site';
import { resolveAssetUrl } from '@/lib/studio-db';
import { getImmediateThumb, getProjectSlides } from '@/lib/media';
import {
  AnimatedCounter,
  CINEMA_EASE,
  HeroScrollMedallion,
  useManilaClock,
} from './MotionPrimitives';
import { SmartMediaThumb } from './SmartMediaThumb';

interface HeroSectionProps {
  site: SiteData;
  publishedItems: Array<{ item: WorkItem; globalIndex: number }>;
  colorScheme: 'dark' | 'light';
  onOpenProject: (globalIndex: number, mode?: 'media' | 'compare' | 'sheet') => void;
  onOpenDossier?: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  site,
  publishedItems,
  colorScheme,
  onOpenProject,
  onOpenDossier,
}) => {
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const heroInBand = useInView(heroSectionRef, {
    margin: '-36% 0px -36% 0px',
    amount: 'some',
  });
  const [atTop, setAtTop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.scrollY < 120 : true,
  );
  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 120);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const heroActive = heroInBand || atTop;

  const { scrollYProgress } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const bgParallaxY = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const bgParallaxScale = useTransform(scrollYProgress, [0, 1], [1, 1.07]);
  const hero = site.hero;
  const bgMode = hero.bgMode || (hero.reelImages?.length ? 'reel' : hero.video ? 'video' : 'image');

  const reelFrames = useMemo(() => {
    if (Array.isArray(hero.reelImages) && hero.reelImages.length > 0) {
      return hero.reelImages.map((src) => resolveAssetUrl(src)).filter(Boolean);
    }
    const fromWork = publishedItems
      .filter(({ item }) => item.category === 'photography')
      .flatMap(({ item }) => getProjectSlides(item).slice(0, 2).map((s) => resolveAssetUrl(s.src)))
      .filter(Boolean)
      .slice(0, 4);
    if (fromWork.length > 0) return fromWork;
    return hero.bgImage ? [resolveAssetUrl(hero.bgImage)] : [];
  }, [hero.reelImages, hero.bgImage, publishedItems]);

  const [reelIdx, setReelIdx] = useState(0);
  const manilaClock = useManilaClock();

  useEffect(() => {
    if (bgMode !== 'reel' || reelFrames.length <= 1) return;
    const id = setInterval(() => {
      setReelIdx((prev) => (prev + 1) % reelFrames.length);
    }, 5600);
    return () => clearInterval(id);
  }, [bgMode, reelFrames.length]);

  const headlineLines = String(hero.headline || 'Capturing Moments.\nCreating Stories.').split('\n');
  const overlayPct = hero.overlayOpacity ?? 68;
  const grayPct = hero.grayscale ?? 10;

  // Pick curated items for the right-side Glass Bento Showcase
  const featuredEntry =
    publishedItems.find(({ item }) => item.category === 'photography' && item.size === 'wide') ||
    publishedItems[0];

  const secondaryEntry =
    publishedItems.find(
      ({ item }) =>
        item !== featuredEntry?.item &&
        ((item.beforeSrc && item.afterSrc) || item.category === 'videography'),
    ) ||
    publishedItems.find(({ item }) => item !== featuredEntry?.item) ||
    featuredEntry;

  const totalFramesCount = useMemo(
    () =>
      publishedItems.reduce(
        (acc, { item }) => acc + Math.max(1, getProjectSlides(item).length),
        0,
      ),
    [publishedItems],
  );

  const bioParts = useMemo(() => {
    const raw = hero.bioSentence || '';
    const withLoc = raw.replace('{location}', site.location || 'Available Worldwide');
    return withLoc.split('{name}');
  }, [hero.bioSentence, site.location]);

  return (
    <section
      ref={heroSectionRef}
      aria-label="Introduction"
      className={clsx(
        'cinema-chapter relative flex min-h-dvh items-center overflow-hidden px-[var(--pad)] pt-24 pb-6 transition-opacity duration-500 sm:pt-26 sm:pb-8',
        heroActive ? 'opacity-100' : 'pointer-events-none opacity-0 select-none',
      )}
    >
      {/* Scroll-Linked Parallax Background Media Layer */}
      <motion.div
        style={{ y: bgParallaxY, scale: bgParallaxScale }}
        className="pointer-events-none absolute -inset-y-[6%] inset-x-0 z-0 overflow-hidden will-change-transform"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 56% at 82% 20%, rgba(232, 192, 125, 0.16) 0%, transparent 65%), linear-gradient(155deg, var(--bg-charcoal) 0%, var(--bg) 70%)',
          }}
        />

        {bgMode === 'reel' &&
          reelFrames.map((frameUrl, idx) => {
            const active = idx === reelIdx % reelFrames.length;
            return (
              <img
                key={`${frameUrl}-${idx}`}
                src={frameUrl}
                alt=""
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                decoding={idx === 0 ? 'sync' : 'async'}
                style={{ filter: `grayscale(${grayPct}%) contrast(1.06)` }}
                className={clsx(
                  'absolute inset-0 h-full w-full object-cover transition-opacity duration-[1600ms] ease-out',
                  active ? 'animate-ken-burns opacity-100' : 'opacity-0',
                )}
              />
            );
          })}

        {bgMode === 'image' && (hero.bgImage || hero.poster) && (
          <img
            src={resolveAssetUrl(hero.bgImage || hero.poster)}
            alt=""
            fetchPriority="high"
            style={{ filter: `grayscale(${grayPct}%) contrast(1.05)` }}
            className="animate-ken-burns relative z-10 h-full w-full object-cover"
          />
        )}

        {bgMode === 'video' && hero.video && (
          <video
            src={resolveAssetUrl(hero.video)}
            poster={resolveAssetUrl(hero.bgImage || hero.poster)}
            autoPlay
            muted
            loop
            playsInline
            style={{ filter: `grayscale(${grayPct}%) contrast(1.05)` }}
            className="relative z-10 h-full w-full object-cover"
          />
        )}

        {/* Adaptive Cinema / Warm Gallery Veil */}
        <div
          className="absolute inset-0 z-20"
          style={{
            background:
              colorScheme === 'light'
                ? 'radial-gradient(56% 52% at 82% 22%, rgba(157, 105, 30, 0.14) 0%, transparent 62%), linear-gradient(180deg, rgba(245, 242, 235, 0.87) 0%, rgba(245, 242, 235, 0.82) 45%, rgba(245, 242, 235, 0.94) 85%, #f5f2eb 100%)'
                : `radial-gradient(60% 55% at 80% 22%, rgba(232, 192, 125, 0.1) 0%, transparent 62%), radial-gradient(76% 76% at 20% 56%, rgba(10, 10, 11, ${(overlayPct / 100).toFixed(2)}) 0%, transparent 74%), linear-gradient(180deg, rgba(10, 10, 11, ${(overlayPct / 100).toFixed(2)}) 0%, rgba(10, 10, 11, ${((overlayPct * 0.62) / 100).toFixed(2)}) 44%, rgba(10, 10, 11, 0.9) 87%, var(--bg) 100%)`,
          }}
        />
      </motion.div>

      {/* Subtle Cinema Viewfinder Reticles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-7 top-22 bottom-7 z-10 hidden opacity-35 lg:block"
      >
        <span className="vf-corner vf-corner--tl" />
        <span className="vf-corner vf-corner--tr" />
        <span className="vf-corner vf-corner--bl" />
        <span className="vf-corner vf-corner--br" />
      </div>

      {/* Main Content Container */}
      <div className="relative z-20 mx-auto grid w-full max-w-[1400px] gap-8 sm:gap-11">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Editorial Column */}
          <div className="flex flex-col items-start lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: CINEMA_EASE }}
              className="mb-5 inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/60 px-4 py-1.5 backdrop-blur-md"
            >
              <span className="pulse-dot" aria-hidden="true" />
              <span className="font-mono-tech text-[11px] font-medium tracking-[0.16em] text-[var(--neutral)] uppercase">
                {(site.roles || []).join(' · ')}
              </span>
              <span className="h-1 w-1 rounded-full bg-[var(--muted)]" aria-hidden="true" />
              <span className="font-mono-tech text-[11px] tracking-[0.14em] text-[var(--accent)] uppercase">
                {site.location}
              </span>
            </motion.div>

            <h1 className="font-display m-0 mb-5 text-[clamp(2.65rem,5.4vw,5rem)] leading-[0.98] font-extrabold tracking-[-0.04em] text-balance">
              {headlineLines.map((line, i) => (
                <span key={i} className="block overflow-hidden pb-1">
                  <motion.span
                    initial={{ opacity: 0, y: '90%' }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.82, delay: 0.08 + i * 0.12, ease: CINEMA_EASE }}
                    className={clsx(
                      'inline-block',
                      i > 0 &&
                        'font-serif-editorial text-[1.14em] leading-[0.98] font-medium tracking-[-0.015em] text-[var(--accent)]',
                    )}
                  >
                    {line}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.28, ease: CINEMA_EASE }}
              className="max-w-[58ch]"
            >
              {hero.subheadline && (
                <p className="m-0 mb-3 text-base leading-relaxed font-normal text-[var(--text)] sm:text-xl">
                  {hero.subheadline}
                </p>
              )}
              {hero.bioSentence && (
                <p className="m-0 mb-7 text-sm leading-relaxed text-[var(--neutral)] sm:text-[15px]">
                  {bioParts.length > 1 ? (
                    <>
                      {bioParts[0]}
                      <strong className="font-semibold text-[var(--text)]">{site.name}</strong>
                      {bioParts.slice(1).join(site.name)}
                    </>
                  ) : (
                    hero.bioSentence
                  )}
                </p>
              )}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.38, ease: CINEMA_EASE }}
              className="flex flex-wrap items-center gap-3.5"
            >
              <a
                href="#work"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[var(--text)] px-7 py-3.5 text-xs font-semibold tracking-[0.09em] text-[var(--bg)] uppercase shadow-lg transition-all duration-300 hover:-translate-y-0.5 hover:bg-[var(--accent)] hover:text-[#0a0a0b]"
              >
                <span>{hero.primaryCta || 'Explore My Work'}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </a>
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--bg)]/50 px-7 py-3.5 text-xs font-semibold tracking-[0.09em] text-[var(--text)] uppercase backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-line)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]"
              >
                <span>{hero.secondaryCta || 'Get in Touch'}</span>
              </a>
              {onOpenDossier && (
                <button
                  type="button"
                  onClick={onOpenDossier}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)]/75 px-5 py-3.5 text-xs font-semibold tracking-[0.08em] text-[var(--neutral)] uppercase backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-line)] hover:text-[var(--accent)]"
                >
                  <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>Studio Dossier</span>
                </button>
              )}
            </motion.div>

            {/* Cinema Reel Interactive Frame Scrub Pills */}
            {bgMode === 'reel' && reelFrames.length > 1 && (
              <div className="mt-7 flex items-center gap-3">
                <span className="font-mono-tech text-[10px] tracking-[0.18em] text-[var(--muted)] uppercase">
                  Showreel Frame {String((reelIdx % reelFrames.length) + 1).padStart(2, '0')}/
                  {String(reelFrames.length).padStart(2, '0')}
                </span>
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Hero showreel frames">
                  {reelFrames.map((_, idx) => {
                    const active = idx === reelIdx % reelFrames.length;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setReelIdx(idx)}
                        aria-label={`Showreel frame ${idx + 1}`}
                        className={clsx(
                          'h-1.5 rounded-full transition-all duration-300',
                          active
                            ? 'w-7 bg-[var(--accent)]'
                            : 'w-2 bg-[var(--text)]/25 hover:bg-[var(--text)]/50',
                        )}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Interactive 3-Card Glass Bento Showcase */}
          {featuredEntry && (
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.88, delay: 0.22, ease: CINEMA_EASE }}
              className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-5"
            >
              {/* Top Wide Featured Card */}
              <article
                tabIndex={0}
                role="button"
                data-cursor={`VIEW ${getProjectSlides(featuredEntry.item).length} FRAMES`}
                onClick={() => onOpenProject(featuredEntry.globalIndex, 'media')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenProject(featuredEntry.globalIndex, 'media');
                  }
                }}
                aria-label={`Open featured project: ${featuredEntry.item.title}`}
                className="group relative aspect-[16/10.4] cursor-pointer overflow-hidden rounded-[22px] border border-[var(--line-strong)] bg-[var(--surface)] shadow-[var(--shadow-lg)] transition-colors duration-300 hover:border-[var(--accent-line)] sm:col-span-2"
              >
                <SmartMediaThumb
                  src={getImmediateThumb(featuredEntry.item).thumbUrl}
                  vimeoSource={getImmediateThumb(featuredEntry.item).vimeoSource}
                  alt={featuredEntry.item.title}
                  priority
                />

                <div className="pointer-events-none absolute inset-x-3.5 top-3.5 z-10 flex items-center justify-between gap-2">
                  <span className="font-mono-tech rounded-full border border-[#e8c07d]/45 bg-[#0a0a0c]/75 px-3 py-1 text-[10px] font-medium tracking-[0.1em] text-[#e8c07d] uppercase backdrop-blur-md">
                    Featured Series
                  </span>
                  <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0a0a0c]/75 px-3 py-1 text-[10px] text-[#f5f4f0] uppercase backdrop-blur-md">
                    <Layers className="h-3 w-3 text-[#e8c07d]" />
                    <span>{getProjectSlides(featuredEntry.item).length} Frames</span>
                  </span>
                </div>

                <div className="absolute inset-x-3 bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-[#0c0c0f]/82 px-4 py-3 text-[#f5f4f0] backdrop-blur-xl">
                  <div className="min-w-0">
                    <span className="font-mono-tech block truncate text-[10px] tracking-[0.16em] text-[#e8c07d] uppercase">
                      {featuredEntry.item.category} · {featuredEntry.item.tag}
                    </span>
                    <h2 className="font-display m-0 truncate text-base font-bold">
                      {featuredEntry.item.title}
                    </h2>
                  </div>
                  <span className="grid h-8.5 w-8.5 shrink-0 place-items-center rounded-full bg-[#f5f4f0] text-[#0a0a0b] transition-all duration-300 group-hover:scale-105 group-hover:bg-[#e8c07d]">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </article>

              {/* Bottom Left Archive Counter Card */}
              <div
                className="flex flex-col justify-between rounded-[22px] border border-[var(--line-strong)] p-5 shadow-[var(--shadow-md)]"
                style={{
                  background:
                    'radial-gradient(120% 90% at 100% 0%, var(--accent-soft) 0%, transparent 62%), var(--surface)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[10px] tracking-[0.16em] text-[var(--muted)] uppercase">
                    Curated Archive
                  </span>
                  <span className="pulse-dot" aria-hidden="true" />
                </div>
                <div className="mt-4">
                  <div className="font-display text-4xl leading-none font-extrabold tracking-tight text-[var(--text)]">
                    <AnimatedCounter target={totalFramesCount} />
                    <span className="font-serif-editorial ml-0.5 font-medium text-[var(--accent)]">
                      +
                    </span>
                  </div>
                  <p className="m-0 mt-1.5 text-xs leading-snug text-[var(--neutral)]">
                    Graded stills &amp; films across {publishedItems.length} published productions.
                  </p>
                </div>
              </div>

              {/* Bottom Right Film / Secondary Spotlight Card */}
              {secondaryEntry && (
                <article
                  tabIndex={0}
                  role="button"
                  data-cursor={
                    secondaryEntry.item.mediaType === 'video' ? '▶ PLAY FILM' : 'INSPECT SERIES'
                  }
                  onClick={() =>
                    onOpenProject(
                      secondaryEntry.globalIndex,
                      secondaryEntry.item.beforeSrc && secondaryEntry.item.afterSrc
                        ? 'compare'
                        : 'media',
                    )
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onOpenProject(secondaryEntry.globalIndex, 'media');
                    }
                  }}
                  aria-label={`Inspect ${secondaryEntry.item.title}`}
                  className="group relative aspect-[16/10] cursor-pointer overflow-hidden rounded-[22px] border border-[var(--line-strong)] bg-[var(--surface)] shadow-[var(--shadow-lg)] transition-colors duration-300 hover:border-[var(--accent-line)] sm:aspect-[4/3.15]"
                >
                  <SmartMediaThumb
                    src={getImmediateThumb(secondaryEntry.item).thumbUrl}
                    vimeoSource={getImmediateThumb(secondaryEntry.item).vimeoSource}
                    alt={secondaryEntry.item.title}
                    className={clsx(
                      secondaryEntry.item.mediaType === 'video' && 'brightness-125 contrast-105',
                    )}
                  />

                  <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between">
                    <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-[#e8c07d]/45 bg-[#0a0a0c]/75 px-2.5 py-1 text-[9.5px] tracking-[0.1em] text-[#e8c07d] uppercase backdrop-blur-md">
                      {secondaryEntry.item.mediaType === 'video' ? (
                        <>
                          <Film className="h-2.5 w-2.5" />
                          <span>Film Cut</span>
                        </>
                      ) : (
                        <span>{secondaryEntry.item.tag}</span>
                      )}
                    </span>
                  </div>

                  {secondaryEntry.item.mediaType === 'video' && (
                    <span className="pointer-events-none absolute top-1/2 left-1/2 z-10 grid h-10 w-10 -translate-x-1/2 -translate-y-2/3 place-items-center rounded-full border border-white/50 bg-black/55 text-white backdrop-blur-md transition-all group-hover:scale-110 group-hover:border-[#e8c07d] group-hover:bg-[#e8c07d] group-hover:text-black">
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    </span>
                  )}

                  <div className="absolute inset-x-2.5 bottom-2.5 z-10 flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#0c0c0f]/82 px-3 py-2 text-[#f5f4f0] backdrop-blur-xl">
                    <div className="min-w-0">
                      <span className="font-mono-tech block truncate text-[9px] tracking-[0.14em] text-[#e8c07d] uppercase">
                        {secondaryEntry.item.category}
                      </span>
                      <h3 className="font-display m-0 truncate text-xs font-bold">
                        {secondaryEntry.item.title}
                      </h3>
                    </div>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f5f4f0] text-[#0a0a0b] transition-colors group-hover:bg-[#e8c07d]">
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </article>
              )}
            </motion.div>
          )}
        </div>

        {/* Bottom Metadata Glass Strip */}
        <motion.dl
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.78, delay: 0.44, ease: CINEMA_EASE }}
          className="m-0 grid grid-cols-1 gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/80 px-6 py-4 shadow-[var(--shadow-md)] backdrop-blur-xl sm:grid-cols-4 sm:gap-6"
        >
          <div>
            <dt className="font-mono-tech mb-1 text-[10px] tracking-[0.18em] text-[var(--muted)] uppercase">
              Disciplines
            </dt>
            <dd className="m-0 text-sm font-medium text-[var(--text)]">
              {(site.roles || []).join(' · ')}
            </dd>
          </div>
          <div>
            <dt className="font-mono-tech mb-1 text-[10px] tracking-[0.18em] text-[var(--muted)] uppercase">
              Direct Bookings
            </dt>
            <dd className="m-0 text-sm font-medium">
              <a
                href={`mailto:${site.contact?.email || ''}`}
                className="text-[var(--neutral)] transition-colors hover:text-[var(--accent)]"
              >
                {site.contact?.email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-mono-tech mb-1 text-[10px] tracking-[0.18em] text-[var(--muted)] uppercase">
              Availability
            </dt>
            <dd className="m-0 flex items-center gap-2 text-sm font-medium text-[var(--text)]">
              <span className="pulse-dot" aria-hidden="true" />
              <span>{site.location || 'Available Worldwide'}</span>
            </dd>
          </div>
          <div>
            <dt className="font-mono-tech mb-1 text-[10px] tracking-[0.18em] text-[var(--muted)] uppercase">
              Studio Timezone
            </dt>
            <dd className="font-mono-tech m-0 flex items-center gap-1.5 text-xs font-medium text-[var(--accent)]">
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{manilaClock || 'MNL · GMT+8'}</span>
            </dd>
          </div>
        </motion.dl>

        {/* Standout Rotating Aperture Scroll-Down Animation */}
        <HeroScrollMedallion targetHref="#work" />
      </div>
    </section>
  );
};
