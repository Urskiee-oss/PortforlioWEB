import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { PortfolioCategory, SiteData } from '@/types/site';
import {
  clearStudioDraft,
  computeSiteFingerprint,
  fetchLiveSiteData,
  preloadLocalMediaUrls,
  readStudioDraft,
  STORAGE_KEYS,
} from '@/lib/studio-db';
import { ShutterIntro } from './components/ShutterIntro';
import { CinemaCursor } from './components/CinemaCursor';
import { AmbientCinemaGlow } from './components/MotionPrimitives';
import { CommandPalette } from './components/CommandPalette';
import { FloatingNav, type VisitorVisualPrefs } from './components/FloatingNav';
import { HeroSection } from './components/HeroSection';
import { PortfolioGridSection } from './components/PortfolioGridSection';
import { EditorialManifesto } from './components/EditorialManifesto';
import { ScrollTelemetryRail } from './components/ScrollTelemetryRail';
import { CreatorDossierModal } from './components/CreatorDossierModal';
import { GearAndProcessSection } from './components/GearAndProcessSection';
import { ExperienceCredentialsSection } from './components/ExperienceCredentialsSection';
import { AboutServicesContact } from './components/AboutServicesContact';
import { MoodboardDrawer } from './components/MoodboardDrawer';
import { LightboxModal, type LightboxViewMode } from './components/LightboxModal';

const SHORTLIST_KEY = 'uri_visuals_moodboard_shortlist';
const VISITOR_PREFS_KEY = 'uri_visuals_visitor_prefs';

export const PortfolioApp: React.FC = () => {
  const [liveSite, setLiveSite] = useState<SiteData | null>(null);
  const [site, setSite] = useState<SiteData | null>(null);
  const [isLocalDraft, setIsLocalDraft] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [colorScheme, setColorScheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.colorScheme);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return 'dark';
  });

  const [shortlistedIds, setShortlistedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SHORTLIST_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [activeCategory, setActiveCategory] = useState<'all' | PortfolioCategory>('all');
  const [selectedProjectType, setSelectedProjectType] = useState<string>('');
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [dossierOpen, setDossierOpen] = useState<boolean>(false);

  const [hasStoredVisualPrefs] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(VISITOR_PREFS_KEY));
    } catch {
      return false;
    }
  });

  const [visualPrefs, setVisualPrefs] = useState<VisitorVisualPrefs>(() => {
    try {
      const raw = localStorage.getItem(VISITOR_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<VisitorVisualPrefs>;
        return {
          accentHex: parsed.accentHex || '#e8c07d',
          filmGrain: parsed.filmGrain || 'subtle',
          customCursor: parsed.customCursor !== false,
        };
      }
    } catch {
      // ignore
    }
    return {
      accentHex: '#e8c07d',
      filmGrain: 'subtle',
      customCursor: true,
    };
  });

  const handleChangeVisualPrefs = useCallback((next: VisitorVisualPrefs) => {
    setVisualPrefs(next);
    try {
      localStorage.setItem(VISITOR_PREFS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [lightboxMode, setLightboxMode] = useState<LightboxViewMode>('media');
  const [lightboxInitialSlide, setLightboxInitialSlide] = useState<number>(0);

  const isPreviewIframe = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).has('preview');
  }, []);

  useEffect(() => {
    document.documentElement.dataset.colorScheme = colorScheme;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        colorScheme === 'light' ? '#f5f2eb' : site?.theme?.bg || '#0a0a0b',
      );
    }
  }, [colorScheme, site?.theme?.bg]);

  useEffect(() => {
    if (!site) return;
    document.title = site.tabTitle || `${site.shortName || 'uri.visuals'} — Portfolio`;
    const root = document.documentElement;
    if (site.theme) {
      if (site.theme.bg) root.style.setProperty('--bg', site.theme.bg);
      if (site.theme.bgCharcoal) root.style.setProperty('--bg-charcoal', site.theme.bgCharcoal);
      if (site.theme.text) root.style.setProperty('--text', site.theme.text);
      if (site.theme.neutral) root.style.setProperty('--neutral', site.theme.neutral);
    }
    if (!hasStoredVisualPrefs) {
      setVisualPrefs({
        accentHex: site.theme?.accent || '#e8c07d',
        filmGrain: site.motionConfig?.filmGrain || 'subtle',
        customCursor: site.motionConfig?.enableCustomCursor !== false,
      });
    }
  }, [site, hasStoredVisualPrefs]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', visualPrefs.accentHex);
    const grainMap: Record<VisitorVisualPrefs['filmGrain'], string> = {
      off: '0',
      subtle: '0.028',
      heavy: '0.062',
    };
    root.style.setProperty('--grain-opacity', grainMap[visualPrefs.filmGrain] || '0.028');
  }, [visualPrefs]);

  const toggleShortlist = useCallback((id: string) => {
    setShortlistedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(SHORTLIST_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const clearShortlist = useCallback(() => {
    setShortlistedIds([]);
    try {
      localStorage.removeItem(SHORTLIST_KEY);
    } catch {
      // ignore
    }
  }, []);

  const syncWithStudioDraft = useCallback(async (baseLive: SiteData) => {
    const liveFp = computeSiteFingerprint(baseLive);
    const draft = await readStudioDraft();
    if (!draft?.data || !Array.isArray(draft.data.work)) {
      setIsLocalDraft(false);
      setSite(baseLive);
      return;
    }
    if (!draft.baseFingerprint || draft.baseFingerprint !== liveFp) {
      await clearStudioDraft();
      setIsLocalDraft(false);
      setSite(baseLive);
      return;
    }
    await preloadLocalMediaUrls(draft.data);
    setIsLocalDraft(true);
    setSite(draft.data);
  }, []);

  useEffect(() => {
    let active = true;
    fetchLiveSiteData()
      .then(async (fetched) => {
        if (!active) return;
        setLiveSite(fetched);
        await syncWithStudioDraft(fetched);

        const params = new URLSearchParams(window.location.search);
        const projId = params.get('project');
        const frameNum = Number(params.get('frame') || '1');
        if (projId) {
          const idx = (fetched.work || []).findIndex(
            (w) => !w.hidden && w.id.toLowerCase() === projId.toLowerCase(),
          );
          if (idx >= 0) {
            setLightboxInitialSlide(Math.max(0, frameNum - 1));
            setLightboxMode('media');
            setLightboxIndex(idx);
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError((err as Error)?.message || 'Unable to load portfolio');
      });
    return () => {
      active = false;
    };
  }, [syncWithStudioDraft]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === 'URI_CMS_PREVIEW' && e.data?.payload) {
        const previewData = e.data.payload as SiteData;
        preloadLocalMediaUrls(previewData).then(() => setSite(previewData));
      }
    };
    window.addEventListener('message', onMsg);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      channel = new BroadcastChannel('uri_visuals_sync');
      channel.addEventListener('message', (e) => {
        if (!liveSite) return;
        if (e.data?.type === 'URI_CMS_RESET') {
          setIsLocalDraft(false);
          setSite(liveSite);
        } else if (e.data?.type === 'URI_CMS_SYNC') {
          syncWithStudioDraft(liveSite);
        }
      });
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
      const tag = (document.activeElement as HTMLElement | null)?.tagName || '';
      if (
        e.shiftKey &&
        (e.key === 'A' || e.key === 'a') &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)
      ) {
        window.location.href = '/admin';
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('message', onMsg);
      window.removeEventListener('keydown', onKeyDown);
      channel?.close();
    };
  }, [liveSite, syncWithStudioDraft]);

  const toggleColorScheme = () => {
    setColorScheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem(STORAGE_KEYS.colorScheme, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const publishedItems = useMemo(() => {
    if (!site?.work) return [];
    return site.work
      .map((item, globalIndex) => ({ item, globalIndex }))
      .filter(({ item }) => !item.hidden);
  }, [site]);

  const shortlistedEntries = useMemo(
    () => publishedItems.filter(({ item }) => shortlistedIds.includes(item.id)),
    [publishedItems, shortlistedIds],
  );

  const hasEditingWork = useMemo(
    () => publishedItems.some(({ item }) => item.category === 'editing'),
    [publishedItems],
  );

  const openProject = (
    globalIndex: number,
    mode: LightboxViewMode = 'media',
    slideIdx = 0,
  ) => {
    setLightboxInitialSlide(slideIdx);
    setLightboxMode(mode);
    setLightboxIndex(globalIndex);
  };

  const closeProject = () => {
    setLightboxIndex(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('project') || url.searchParams.has('frame')) {
        url.searchParams.delete('project');
        url.searchParams.delete('frame');
        window.history.replaceState({}, '', url.toString());
      }
    }
  };

  const handleInquireFromLightbox = (cat: string) => {
    const types = site?.contact?.projectTypes || [];
    const match = types.find((t) => t.toLowerCase().includes(cat.toLowerCase()));
    if (match) setSelectedProjectType(match);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
  };

  if (loadError) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#0a0a0b] p-6 text-center text-[#f5f4f0]">
        <div className="max-w-md space-y-3 rounded-2xl border border-white/12 bg-[#141418] p-6">
          <p className="font-display text-lg font-bold">Unable to load portfolio</p>
          <p className="text-xs text-[#8c8a84]">{loadError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-[#e8c07d] px-5 py-2 text-xs font-semibold text-[#0a0a0b] uppercase"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }

  if (!site) {
    return <div className="min-h-screen bg-[var(--bg)]" />;
  }

  return (
    <div id="top" className="relative min-h-screen">
      <div className="film-grain" aria-hidden="true" />
      <AmbientCinemaGlow />
      {visualPrefs.customCursor && <CinemaCursor />}
      {site.motionConfig?.enableScrollRail !== false && <ScrollTelemetryRail />}

      <ShutterIntro config={site.introAnimation} fallbackWord={site.shortName} />

      <FloatingNav
        shortName={site.shortName}
        colorScheme={colorScheme}
        onToggleColorScheme={toggleColorScheme}
        onSelectCategory={setActiveCategory}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenDossier={() => setDossierOpen(true)}
        visualPrefs={visualPrefs}
        onChangeVisualPrefs={handleChangeVisualPrefs}
        hasEditingWork={hasEditingWork}
      />

      <main className="relative z-10">
        <HeroSection
          site={site}
          publishedItems={publishedItems}
          colorScheme={colorScheme}
          onOpenProject={(idx, m) => openProject(idx, m, 0)}
          onOpenDossier={() => setDossierOpen(true)}
        />

        <PortfolioGridSection
          roles={site.roles}
          publishedItems={publishedItems}
          activeCategory={activeCategory}
          onChangeCategory={setActiveCategory}
          shortlistedIds={shortlistedIds}
          onToggleShortlist={toggleShortlist}
          onOpenProject={openProject}
        />

        {site.motionConfig?.enableManifesto !== false && (
          <EditorialManifesto quote={site.motionConfig?.manifestoQuote} />
        )}

        <GearAndProcessSection sampleImageSrc={site.hero?.bgImage} />

        <ExperienceCredentialsSection
          site={site}
          onOpenDossier={() => setDossierOpen(true)}
        />

        <AboutServicesContact
          site={site}
          selectedProjectType={selectedProjectType}
          onSelectProjectType={setSelectedProjectType}
          referenceProjects={shortlistedEntries.map(({ item }) => ({
            id: item.id,
            title: item.title,
          }))}
          onRemoveReference={toggleShortlist}
        />
      </main>

      {/* Owner-only Local Studio Draft Banner */}
      {isLocalDraft && !isPreviewIframe && (
        <div className="fixed bottom-5 left-5 z-[95] inline-flex items-center gap-3 rounded-full border border-[var(--accent-line)] bg-[var(--glass-strong)] py-1.5 pr-2 pl-4 shadow-[var(--shadow-md)] backdrop-blur-xl">
          <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          <span className="font-mono-tech text-[11px] text-[var(--text)]">
            Previewing unpublished Studio draft
          </span>
          <a
            href="/admin"
            className="font-mono-tech rounded-full border border-[var(--line-strong)] px-3 py-1 text-[10px] font-semibold uppercase hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Edit
          </a>
          <button
            type="button"
            onClick={async () => {
              await clearStudioDraft();
              setIsLocalDraft(false);
              if (liveSite) setSite(liveSite);
            }}
            className="font-mono-tech rounded-full bg-[var(--accent)] px-3 py-1 text-[10px] font-semibold text-[#0a0a0b] uppercase hover:opacity-90"
          >
            Show Live
          </button>
        </div>
      )}

      {/* Client Reference Moodboard Shortlist Pill & Drawer */}
      {!isPreviewIframe && (
        <MoodboardDrawer
          shortlistedItems={shortlistedEntries}
          onRemove={toggleShortlist}
          onClear={clearShortlist}
          onAttachToInquiry={() => {
            document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onOpenProject={(idx) => openProject(idx, 'media', 0)}
        />
      )}

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        site={site}
        publishedItems={publishedItems}
        colorScheme={colorScheme}
        onToggleColorScheme={toggleColorScheme}
        onOpenProject={(idx, m) => openProject(idx, m, 0)}
        onOpenDossier={() => setDossierOpen(true)}
      />

      <CreatorDossierModal
        open={dossierOpen}
        onClose={() => setDossierOpen(false)}
        site={site}
      />

      <LightboxModal
        items={publishedItems}
        activeGlobalIndex={lightboxIndex}
        initialMode={lightboxMode}
        initialSlideIndex={lightboxInitialSlide}
        onClose={closeProject}
        onSelectGlobalIndex={(idx) => {
          setLightboxInitialSlide(0);
          setLightboxIndex(idx);
        }}
        onInquireCategory={handleInquireFromLightbox}
      />
    </div>
  );
};
