import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  CloudUpload,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  GripVertical,
  Images,
  Laptop,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Mail,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Undo2,
  Upload,
  User,
  Wrench,
} from 'lucide-react';
import type { HeroBgMode, PortfolioCategory, SiteData, WorkItem } from '@/types/site';
import {
  appendActivityLog,
  clearActivityLog,
  clearStudioDraft,
  computeSiteFingerprint,
  fetchLiveSiteData,
  preloadLocalMediaUrls,
  readActivityLog,
  readStudioDraft,
  resolveAssetUrl,
  STORAGE_KEYS,
  writeStudioDraft,
} from '@/lib/studio-db';
import {
  formatBytes,
  getImmediateThumb,
  getProjectSlides,
  optimizeAndStoreImage,
  storeVideoAsset,
} from '@/lib/media';
import {
  publishPortfolioAtomically,
  type PublishProgressItem,
} from '@/lib/github-publish';
import { SmartMediaThumb } from '@/portfolio/components/SmartMediaThumb';
import { getResolvedCredentials, getResolvedExperience } from '@/lib/experience-defaults';
import { clearAdminSession, getActiveAdminSession } from '@/lib/admin-auth';
import { AdminLoginScreen } from './AdminLoginScreen';
import { ProjectEditorModal } from './ProjectEditorModal';

type AdminTab =
  | 'dashboard'
  | 'portfolio'
  | 'media'
  | 'hero'
  | 'about'
  | 'experience'
  | 'services'
  | 'contact'
  | 'appearance'
  | 'publish';

const THEME_PRESETS = [
  {
    name: 'Tungsten Cinema (Signature)',
    bg: '#0a0a0b',
    bgCharcoal: '#111114',
    text: '#f5f4f0',
    neutral: '#d4d1ca',
    accent: '#e8c07d',
  },
  {
    name: 'Obsidian Silver',
    bg: '#090a0d',
    bgCharcoal: '#111319',
    text: '#f8fafc',
    neutral: '#cbd5e1',
    accent: '#93c5fd',
  },
  {
    name: 'Warm Analog Film',
    bg: '#100d0b',
    bgCharcoal: '#191411',
    text: '#f7f2eb',
    neutral: '#d6ccc0',
    accent: '#e09f5a',
  },
  {
    name: 'Emerald Studio',
    bg: '#080c0a',
    bgCharcoal: '#0f1613',
    text: '#f2f7f4',
    neutral: '#c7d6ce',
    accent: '#6ee7b7',
  },
];

export const AdminApp: React.FC = () => {
  const [liveSite, setLiveSite] = useState<SiteData | null>(null);
  const [site, setSite] = useState<SiteData | null>(null);
  const [history, setHistory] = useState<SiteData[]>([]);
  const [future, setFuture] = useState<SiteData[]>([]);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [saveLabel, setSaveLabel] = useState<string>('Loading Studio...');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [mediaSearch, setMediaSearch] = useState<string>('');

  // Authenticated Admin Session
  const [authUser, setAuthUser] = useState<string | null>(() => {
    const sess = getActiveAdminSession();
    return sess ? sess.user : null;
  });

  // Split Preview
  const [splitPreview, setSplitPreview] = useState<boolean>(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);

  // Portfolio Tab State
  const [catFilter, setCatFilter] = useState<'all' | PortfolioCategory | 'drafts'>('all');
  const [searchText, setSearchText] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | 'new' | null>(null);
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // Activity Log
  const [activities, setActivities] = useState(() => readActivityLog());

  // GitHub Publish State
  const [ghRepo, setGhRepo] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.ghRepo) || 'Urskiee-oss/PortforlioWEB';
    } catch {
      return 'Urskiee-oss/PortforlioWEB';
    }
  });
  const [ghBranch, setGhBranch] = useState('main');
  const [ghToken, setGhToken] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.ghToken) || '';
    } catch {
      return '';
    }
  });
  const [ghCommitMsg, setGhCommitMsg] = useState('Update portfolio via Admin Studio');
  const [publishing, setPublishing] = useState(false);
  const [publishItems, setPublishItems] = useState<PublishProgressItem[]>([]);
  const [publishStatus, setPublishStatus] = useState<string>('');
  const [lastCommitUrl, setLastCommitUrl] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const logAction = useCallback((text: string) => {
    setActivities(appendActivityLog(text));
  }, []);

  // Load Live Site + Hydrate Local Draft
  useEffect(() => {
    let active = true;
    fetchLiveSiteData()
      .then(async (live) => {
        if (!active) return;
        setLiveSite(live);
        const liveFp = computeSiteFingerprint(live);
        const draft = await readStudioDraft();
        if (draft?.data && draft.baseFingerprint === liveFp) {
          await preloadLocalMediaUrls(draft.data);
          setSite(draft.data);
          setSaveLabel('✓ Restored unpublished local draft');
        } else {
          setSite(live);
          setSaveLabel('✓ Synced with live portfolio');
        }
      })
      .catch(() => {
        if (active) setSaveLabel('⚠ Failed to load site.json');
      });
    return () => {
      active = false;
    };
  }, []);

  // Push live updates into Split Preview iframe
  useEffect(() => {
    if (!splitPreview || !site) return;
    const win = previewIframeRef.current?.contentWindow;
    if (win) {
      win.postMessage({ type: 'URI_CMS_PREVIEW', payload: site }, '*');
    }
  }, [site, splitPreview]);

  const commitChange = useCallback(
    (updater: (prev: SiteData) => SiteData, description?: string) => {
      setSite((prev) => {
        if (!prev) return prev;
        const next = updater(structuredClone(prev));
        setHistory((h) => [...h.slice(-24), prev]);
        setFuture([]);
        if (liveSite) {
          setSaveLabel('Saving draft...');
          writeStudioDraft({
            data: next,
            updatedAt: Date.now(),
            baseFingerprint: computeSiteFingerprint(liveSite),
          }).then(() => setSaveLabel('✓ Saved to local Studio draft'));
        }
        if (description) logAction(description);
        return next;
      });
    },
    [liveSite, logAction],
  );

  const handleUndo = useCallback(() => {
    if (!history.length || !site) return;
    const previous = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [site, ...f]);
    setSite(previous);
    if (liveSite) {
      writeStudioDraft({
        data: previous,
        updatedAt: Date.now(),
        baseFingerprint: computeSiteFingerprint(liveSite),
      });
    }
    showToast('Undid last change');
  }, [history, site, liveSite, showToast]);

  const handleRedo = useCallback(() => {
    if (!future.length || !site) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, site]);
    setSite(next);
    if (liveSite) {
      writeStudioDraft({
        data: next,
        updatedAt: Date.now(),
        baseFingerprint: computeSiteFingerprint(liveSite),
      });
    }
    showToast('Redid change');
  }, [future, site, liveSite, showToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        const tag = (document.activeElement as HTMLElement | null)?.tagName || '';
        if (['INPUT', 'TEXTAREA'].includes(tag)) return;
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo]);

  const stats = useMemo(() => {
    const work = site?.work || [];
    const published = work.filter((w) => !w.hidden);
    const totalFrames = published.reduce(
      (acc, w) => acc + Math.max(1, getProjectSlides(w).length),
      0,
    );
    return {
      publishedCount: published.length,
      draftCount: work.filter((w) => w.hidden).length,
      photoCount: published.filter((w) => w.category === 'photography').length,
      videoCount: published.filter((w) => w.category === 'videography').length,
      totalFrames,
    };
  }, [site]);

  const healthChecks = useMemo(() => {
    if (!site) return [];
    const missingSummaries = (site.work || []).filter((w) => !w.hidden && !w.summary?.trim());
    const hasStockPlaceholder =
      (site.hero?.video || '').includes('mozilla.net') ||
      (site.about?.portrait || '').includes('picsum.photos');
    return [
      {
        ok: !hasStockPlaceholder,
        label: hasStockPlaceholder
          ? 'Stock placeholder media detected in Hero or About'
          : '100% authentic portfolio photography & video configured',
      },
      {
        ok: missingSummaries.length === 0,
        label:
          missingSummaries.length === 0
            ? 'All published projects have editorial summaries'
            : `${missingSummaries.length} project(s) could use an editorial summary`,
      },
      {
        ok: Boolean(site.contact?.email),
        label: site.contact?.email
          ? `Direct booking email active (${site.contact.email})`
          : 'No contact email configured',
      },
      {
        ok: stats.publishedCount >= 3,
        label: `${stats.publishedCount} published projects (${stats.totalFrames} total frames)`,
      },
    ];
  }, [site, stats]);

  const filteredProjects = useMemo(() => {
    if (!site?.work) return [];
    const q = searchText.trim().toLowerCase();
    return site.work
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (catFilter === 'drafts') {
          if (!item.hidden) return false;
        } else if (catFilter !== 'all' && item.category !== catFilter) {
          return false;
        }
        if (!q) return true;
        return `${item.title} ${item.tag} ${item.summary} ${item.location || ''}`
          .toLowerCase()
          .includes(q);
      });
  }, [site, catFilter, searchText]);

  // Collect candidate landscape images from work for 1-click Hero Reel picker
  const allPortfolioImages = useMemo(() => {
    if (!site?.work) return [];
    const out: Array<{ src: string; label: string }> = [];
    for (const w of site.work) {
      for (const s of w.gallery || []) {
        if (s.type === 'image' && s.src) {
          out.push({ src: s.src, label: `${w.title} · ${s.caption || 'Frame'}` });
        }
      }
    }
    return out;
  }, [site]);

  const handleExportJson = () => {
    if (!site) return;
    const blob = new Blob([JSON.stringify(site, null, 2) + '\n'], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'site.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded site.json backup');
  };

  const handleImportJson = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    try {
      const text = await f.text();
      const parsed = JSON.parse(text) as SiteData;
      if (!parsed || !Array.isArray(parsed.work)) {
        throw new Error('Invalid site.json format');
      }
      commitChange(() => parsed, 'Imported site.json backup');
      showToast('Imported site.json');
    } catch (err) {
      showToast((err as Error)?.message || 'Failed to import JSON');
    }
  };

  const handleAtomicPublish = async () => {
    if (!site) return;
    if (!ghToken.trim()) {
      setPublishStatus('Please enter a GitHub Personal Access Token (repo scope) first.');
      return;
    }
    setPublishing(true);
    setLastCommitUrl(null);
    setPublishItems([]);
    setPublishStatus('Starting atomic GitHub publish...');

    try {
      localStorage.setItem(STORAGE_KEYS.ghToken, ghToken.trim());
      localStorage.setItem(STORAGE_KEYS.ghRepo, ghRepo.trim());
    } catch {
      // ignore
    }

    try {
      const res = await publishPortfolioAtomically({
        repo: ghRepo.trim(),
        branch: ghBranch.trim() || 'main',
        token: ghToken.trim(),
        commitMessage: ghCommitMsg.trim() || 'Update portfolio via Admin Studio',
        site,
        onProgress: (items, overall) => {
          setPublishItems(items);
          setPublishStatus(overall);
        },
      });
      setLastCommitUrl(res.commitUrl);
      logAction(
        `Published atomically to ${ghRepo} (${res.uploadedFilesCount} new media file(s))`,
      );
      showToast('Published live to GitHub! Vercel is deploying.');
    } catch (err) {
      setPublishStatus(`Error: ${(err as Error)?.message || 'Publish failed'}`);
    } finally {
      setPublishing(false);
    }
  };

  const handleSignOut = () => {
    clearAdminSession();
    setAuthUser(null);
  };

  if (!authUser) {
    return (
      <AdminLoginScreen
        onAuthenticated={(user) => {
          setAuthUser(user);
          showToast(`Welcome back, ${user}`);
        }}
      />
    );
  }

  if (!site) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#09090b] text-sm text-[#8c8a84]">
        Loading uri.visuals Admin Studio…
      </div>
    );
  }

  const allMediaAssets = site.work.flatMap((w, projectIdx) => {
    const slides = getProjectSlides(w);
    return slides.map((s, slideIdx) => ({
      key: `${w.id}-${slideIdx}-${s.src}`,
      projectIdx,
      projectTitle: w.title,
      projectCategory: w.category,
      slideIdx,
      type: s.type,
      src: s.src,
      poster: s.poster || w.poster,
      caption: s.caption || '',
    }));
  });

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      id: 'portfolio',
      label: 'Portfolio Projects',
      icon: <FolderKanban className="h-4 w-4" />,
      badge: site.work.length,
    },
    {
      id: 'media',
      label: 'Media Inspector',
      icon: <Images className="h-4 w-4" />,
      badge: allMediaAssets.length,
    },
    { id: 'hero', label: 'Hero & Showreel', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'about', label: 'About & Toolkit', icon: <User className="h-4 w-4" /> },
    {
      id: 'experience',
      label: 'Experience & Creds',
      icon: <Award className="h-4 w-4" />,
      badge: getResolvedExperience(site).length + getResolvedCredentials(site).length,
    },
    {
      id: 'services',
      label: 'Services',
      icon: <Wrench className="h-4 w-4" />,
      badge: site.services.length,
    },
    { id: 'contact', label: 'Contact & Socials', icon: <Mail className="h-4 w-4" /> },
    { id: 'appearance', label: 'Theme & Motion', icon: <Palette className="h-4 w-4" /> },
    { id: 'publish', label: 'Publish & Backup', icon: <CloudUpload className="h-4 w-4" /> },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#09090c] text-[#f5f4f0]">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0d0d11]/95 px-5 py-3 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-3">
          <a href="/" className="font-display text-lg font-extrabold tracking-tight">
            uri<span className="text-[#e8c07d]">.</span>visuals
          </a>
          <span className="font-mono-tech rounded-full border border-[#e8c07d]/40 bg-[#e8c07d]/12 px-2.5 py-0.5 text-[10px] font-medium tracking-[0.12em] text-[#e8c07d] uppercase">
            Studio v3
          </span>

          <div className="flex items-center gap-1 rounded-full border border-white/12 bg-white/5 p-0.5">
            <button
              type="button"
              disabled={!history.length}
              onClick={handleUndo}
              title="Undo (Cmd/Ctrl + Z)"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[#d4d1ca] hover:bg-white/10 disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              disabled={!future.length}
              onClick={handleRedo}
              title="Redo (Cmd/Ctrl + Shift + Z)"
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-[#d4d1ca] hover:bg-white/10 disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Redo</span>
            </button>
          </div>

          <span className="font-mono-tech hidden text-[11px] text-[#8c8a84] md:inline">
            {saveLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSplitPreview((v) => !v)}
            className={clsx(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              splitPreview
                ? 'border-[#e8c07d] bg-[#e8c07d]/15 text-[#e8c07d]'
                : 'border-white/16 bg-white/5 text-[#d4d1ca] hover:bg-white/10',
            )}
          >
            {splitPreview ? 'Hide Split Preview' : 'Split Live Preview'}
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/16 bg-white/5 px-3.5 py-1.5 text-xs text-[#d4d1ca] hover:bg-white/10"
          >
            <span>Open Portfolio</span>
            <ExternalLink className="h-3 w-3" />
          </a>

          <button
            type="button"
            onClick={() => setActiveTab('publish')}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#e8c07d] px-4 py-1.5 text-xs font-bold tracking-wider text-[#0a0a0b] uppercase hover:opacity-90"
          >
            <CloudUpload className="h-3.5 w-3.5" />
            <span>Publish Live</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            title={`Signed in as ${authUser} — Click to lock & sign out`}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/16 bg-white/5 px-3 py-1.5 text-xs text-[#a1a09a] transition-colors hover:border-red-400/50 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Workspace Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar */}
        <aside className="flex w-60 shrink-0 flex-col justify-between border-r border-white/10 bg-[#0c0c10] p-3 max-lg:hidden">
          <nav className="space-y-1">
            {navItems.map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className={clsx(
                    'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors',
                    active
                      ? 'bg-[#e8c07d] font-semibold text-[#0a0a0b]'
                      : 'text-[#b8b6af] hover:bg-white/6 hover:text-white',
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    {nav.icon}
                    <span>{nav.label}</span>
                  </span>
                  {typeof nav.badge === 'number' && (
                    <span
                      className={clsx(
                        'font-mono-tech rounded-full px-2 py-0.5 text-[10px]',
                        active ? 'bg-black/15 text-[#0a0a0b]' : 'bg-white/8 text-[#8c8a84]',
                      )}
                    >
                      {nav.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-white/10 pt-3">
            <button
              type="button"
              onClick={async () => {
                if (!liveSite) return;
                if (!window.confirm('Discard unpublished local draft edits and reload live site.json?')) {
                  return;
                }
                await clearStudioDraft();
                setSite(liveSite);
                setHistory([]);
                setFuture([]);
                setSaveLabel('✓ Reset to live portfolio');
                showToast('Reset to live portfolio');
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/12 bg-white/4 px-3 py-2 text-[11px] text-[#a1a09a] hover:border-red-400/40 hover:text-red-300"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Discard Local Draft</span>
            </button>
          </div>
        </aside>

        {/* Mobile Tab Strip */}
        <div className="fixed inset-x-0 bottom-0 z-30 flex gap-1.5 overflow-x-auto border-t border-white/12 bg-[#0d0d11]/95 px-3 py-2.5 backdrop-blur-xl lg:hidden">
          {navItems.map((nav) => (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={clsx(
                'shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium',
                activeTab === nav.id ? 'bg-[#e8c07d] font-bold text-[#0a0a0b]' : 'text-[#a1a09a]',
              )}
            >
              {nav.label}
            </button>
          ))}
        </div>

        {/* Main Editor Pane */}
        <main className="flex-1 overflow-y-auto p-6 pb-20 lg:p-8">
          {/* ============ DASHBOARD ============ */}
          {activeTab === 'dashboard' && (
            <div className="mx-auto max-w-5xl space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display m-0 text-2xl font-bold sm:text-3xl">
                    Studio Dashboard
                  </h1>
                  <p className="m-0 mt-1 text-xs text-[#8c8a84]">
                    Manage projects, customize your Hero Cinema Reel, and publish atomically to
                    GitHub + Vercel.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('portfolio');
                      setEditingIndex('new');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e8c07d] px-4 py-2 text-xs font-bold text-[#0a0a0b] uppercase"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>New Project</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('hero')}
                    className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white hover:bg-white/10"
                  >
                    Customize Showreel
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[
                  { label: 'Published Projects', value: stats.publishedCount },
                  { label: 'Total Graded Frames', value: stats.totalFrames },
                  { label: 'Photography Sets', value: stats.photoCount },
                  { label: 'Film Productions', value: stats.videoCount },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="rounded-2xl border border-white/10 bg-[#131318] p-5"
                  >
                    <span className="font-mono-tech text-[10px] tracking-[0.15em] text-[#8c8a84] uppercase">
                      {card.label}
                    </span>
                    <p className="font-display m-0 mt-2 text-3xl font-extrabold text-white">
                      {card.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Circular Readiness Score Gauge */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[#e8c07d]/30 bg-[#131318] p-6 text-center lg:col-span-4">
                  <div className="relative grid h-28 w-28 place-items-center">
                    <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100">
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="7"
                      />
                      <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#e8c07d"
                        strokeWidth="7"
                        strokeLinecap="round"
                        strokeDasharray={264}
                        strokeDashoffset={
                          264 -
                          (264 *
                            Math.round(
                              (healthChecks.filter((h) => h.ok).length /
                                Math.max(1, healthChecks.length)) *
                                100,
                            )) /
                            100
                        }
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-2xl font-extrabold text-white">
                        {Math.round(
                          (healthChecks.filter((h) => h.ok).length /
                            Math.max(1, healthChecks.length)) *
                            100,
                        )}
                        %
                      </span>
                      <span className="font-mono-tech text-[9px] tracking-[0.14em] text-[#e8c07d] uppercase">
                        Studio Score
                      </span>
                    </div>
                  </div>
                  <p className="m-0 mt-3 text-xs font-semibold text-white">
                    Awwwards-Ready Showcase
                  </p>
                  <p className="m-0 mt-1 text-[11px] text-[#8c8a84]">
                    SMPTE Rail, 35mm Reel, Optical Loupe &amp; Cmd+K active.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#131318] p-5 lg:col-span-4">
                  <h2 className="font-display m-0 mb-4 text-base font-bold">
                    Portfolio Health Check
                  </h2>
                  <ul className="m-0 space-y-2.5 list-none p-0">
                    {healthChecks.map((hc, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs">
                        <CheckCircle2
                          className={clsx(
                            'mt-0.5 h-4 w-4 shrink-0',
                            hc.ok ? 'text-[#4ade80]' : 'text-[#e8c07d]',
                          )}
                        />
                        <span className={hc.ok ? 'text-[#d4d1ca]' : 'text-[#e8c07d]'}>
                          {hc.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#131318] p-5 lg:col-span-4">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display m-0 text-base font-bold">
                      Recent Studio Activity
                    </h2>
                    {activities.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          clearActivityLog();
                          setActivities([]);
                        }}
                        className="text-[11px] text-[#8c8a84] hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  {activities.length === 0 ? (
                    <p className="m-0 text-xs text-[#8c8a84]">
                      Edits and GitHub publishes will appear here.
                    </p>
                  ) : (
                    <ul className="m-0 max-h-48 space-y-2 overflow-y-auto list-none p-0 text-xs">
                      {activities.slice(0, 10).map((act) => (
                        <li
                          key={act.id}
                          className="flex items-center justify-between gap-2 border-b border-white/6 pb-1.5 text-[#d4d1ca]"
                        >
                          <span className="truncate">{act.text}</span>
                          <span className="font-mono-tech shrink-0 text-[10px] text-[#8c8a84]">
                            {act.timeLabel ||
                              new Date(act.at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ============ PORTFOLIO PROJECTS ============ */}
          {activeTab === 'portfolio' && (
            <div className="mx-auto max-w-5xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display m-0 text-2xl font-bold">Portfolio Projects</h1>
                  <p className="m-0 mt-1 text-xs text-[#8c8a84]">
                    Reorder featured series, manage multi-photo galleries, pick covers, or toggle
                    drafts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingIndex('new')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#e8c07d] px-5 py-2.5 text-xs font-bold text-[#0a0a0b] uppercase"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Project</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', 'All'],
                      ['photography', 'Photography'],
                      ['videography', 'Videography'],
                      ['editing', 'Editing'],
                      ['drafts', 'Drafts'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCatFilter(id)}
                      className={clsx(
                        'rounded-full px-3.5 py-1.5 text-xs font-medium',
                        catFilter === id
                          ? 'bg-white font-semibold text-[#0a0a0b]'
                          : 'border border-white/12 bg-white/4 text-[#a1a09a] hover:text-white',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Search projects..."
                  className="w-56 rounded-full border border-white/14 bg-[#131318] px-4 py-1.5 text-xs text-white focus:border-[#e8c07d] focus:outline-none"
                />
              </div>

              <div className="space-y-3">
                {filteredProjects.map(({ item, idx }) => {
                  const thumb = getImmediateThumb(item);
                  const slideCount = getProjectSlides(item).length;
                  return (
                    <div
                      key={item.id || idx}
                      draggable
                      onDragStart={() => setDragFromIdx(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverIdx(idx);
                      }}
                      onDragLeave={() => setDragOverIdx((cur) => (cur === idx ? null : cur))}
                      onDrop={() => {
                        if (dragFromIdx !== null && dragFromIdx !== idx) {
                          commitChange((prev) => {
                            const arr = [...prev.work];
                            const [moved] = arr.splice(dragFromIdx, 1);
                            arr.splice(idx, 0, moved);
                            return { ...prev, work: arr };
                          }, `Reordered "${item.title}"`);
                          showToast(`Reordered "${item.title}"`);
                        }
                        setDragFromIdx(null);
                        setDragOverIdx(null);
                      }}
                      onDragEnd={() => {
                        setDragFromIdx(null);
                        setDragOverIdx(null);
                      }}
                      className={clsx(
                        'flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-[#131318] p-3.5 transition-all hover:border-white/25',
                        dragOverIdx === idx
                          ? 'border-[#e8c07d] ring-1 ring-[#e8c07d]/60'
                          : item.hidden
                            ? 'border-dashed border-white/15 opacity-70'
                            : 'border-white/10',
                      )}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <span
                          title="Drag to reorder"
                          className="cursor-grab text-[#8c8a84] hover:text-white active:cursor-grabbing"
                        >
                          <GripVertical className="h-4 w-4" />
                        </span>
                        <div className="h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-black">
                          <SmartMediaThumb
                            src={thumb.thumbUrl}
                            vimeoSource={thumb.vimeoSource}
                            alt={item.title}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono-tech rounded-full bg-white/8 px-2.5 py-0.5 text-[10px] text-[#e8c07d] uppercase">
                              {item.category}
                            </span>
                            <span className="font-mono-tech text-[10.5px] text-[#8c8a84]">
                              {item.tag} · {slideCount} file{slideCount === 1 ? '' : 's'}
                              {item.size ? ` · ${item.size}` : ''}
                            </span>
                            {item.hidden && (
                              <span className="font-mono-tech rounded-full bg-amber-500/20 px-2 py-0.5 text-[9.5px] text-amber-300 uppercase">
                                Draft
                              </span>
                            )}
                          </div>
                          <h3 className="font-display m-0 mt-1 truncate text-base font-bold text-white">
                            {item.title}
                          </h3>
                          {item.summary && (
                            <p className="m-0 mt-0.5 truncate text-xs text-[#8c8a84]">
                              {item.summary}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() =>
                            commitChange((prev) => {
                              const arr = [...prev.work];
                              const [m] = arr.splice(idx, 1);
                              arr.splice(idx - 1, 0, m);
                              return { ...prev, work: arr };
                            }, `Moved "${item.title}" up`)
                          }
                          title="Move earlier"
                          className="rounded-lg border border-white/10 p-2 text-[#a1a09a] hover:bg-white/10 hover:text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === site.work.length - 1}
                          onClick={() =>
                            commitChange((prev) => {
                              const arr = [...prev.work];
                              const [m] = arr.splice(idx, 1);
                              arr.splice(idx + 1, 0, m);
                              return { ...prev, work: arr };
                            }, `Moved "${item.title}" down`)
                          }
                          title="Move later"
                          className="rounded-lg border border-white/10 p-2 text-[#a1a09a] hover:bg-white/10 hover:text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitChange((prev) => {
                              const arr = [...prev.work];
                              arr[idx] = { ...arr[idx], hidden: !arr[idx].hidden };
                              return { ...prev, work: arr };
                            }, `${item.hidden ? 'Published' : 'Hid'} "${item.title}"`)
                          }
                          title={item.hidden ? 'Publish project' : 'Hide as draft'}
                          className="rounded-lg border border-white/10 p-2 text-[#a1a09a] hover:bg-white/10 hover:text-white"
                        >
                          {item.hidden ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            commitChange((prev) => {
                              const copy: WorkItem = {
                                ...structuredClone(item),
                                id: `${item.id}-copy-${Math.random().toString(36).slice(2, 5)}`,
                                title: `${item.title} (Copy)`,
                              };
                              const arr = [...prev.work];
                              arr.splice(idx + 1, 0, copy);
                              return { ...prev, work: arr };
                            }, `Duplicated "${item.title}"`)
                          }
                          title="Duplicate"
                          className="rounded-lg border border-white/10 p-2 text-[#a1a09a] hover:bg-white/10 hover:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const shareUrl = `${window.location.origin}/?project=${encodeURIComponent(item.id)}`;
                              await navigator.clipboard.writeText(shareUrl);
                              showToast(`Copied client proofing link for "${item.title}"`);
                            } catch {
                              // ignore
                            }
                          }}
                          title="Copy direct client proofing link"
                          className="rounded-lg border border-white/10 p-2 text-[#a1a09a] hover:bg-white/10 hover:text-[#e8c07d]"
                        >
                          <Link2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(idx)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8c07d]/40 bg-[#e8c07d]/12 px-3 py-2 text-xs font-semibold text-[#e8c07d] hover:bg-[#e8c07d] hover:text-[#0a0a0b]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!window.confirm(`Delete "${item.title}" from your portfolio?`)) {
                              return;
                            }
                            commitChange(
                              (prev) => ({
                                ...prev,
                                work: prev.work.filter((_, i) => i !== idx),
                              }),
                              `Deleted "${item.title}"`,
                            );
                          }}
                          className="rounded-lg border border-red-500/25 p-2 text-red-400 hover:bg-red-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============ HERO & CINEMA SHOWREEL ============ */}
          {activeTab === 'hero' && (
            <div className="mx-auto max-w-4xl space-y-6">
              <div>
                <h1 className="font-display m-0 text-2xl font-bold">Hero &amp; Showreel</h1>
                <p className="m-0 mt-1 text-xs text-[#8c8a84]">
                  Configure your opening headline, studio identity, and Hero Cinema Reel backdrop.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-[#131318] p-5 sm:grid-cols-3">
                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    Brand Wordmark
                  </span>
                  <input
                    type="text"
                    value={site.shortName}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        shortName: e.target.value,
                        tabTitle: e.target.value,
                      }))
                    }
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm text-white"
                  />
                </label>

                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    Creator Name
                  </span>
                  <input
                    type="text"
                    value={site.name}
                    onChange={(e) => commitChange((p) => ({ ...p, name: e.target.value }))}
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm text-white"
                  />
                </label>

                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    Location / Availability
                  </span>
                  <input
                    type="text"
                    value={site.location}
                    onChange={(e) => commitChange((p) => ({ ...p, location: e.target.value }))}
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm text-white"
                  />
                </label>
              </div>

              <div className="space-y-4 rounded-2xl border border-white/10 bg-[#131318] p-5">
                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    Hero Headline (Line 2 renders in Italic Tungsten Serif)
                  </span>
                  <textarea
                    rows={2}
                    value={site.hero.headline}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        hero: { ...p.hero, headline: e.target.value },
                      }))
                    }
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-sm text-white"
                  />
                </label>

                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    Subheadline
                  </span>
                  <input
                    type="text"
                    value={site.hero.subheadline}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        hero: { ...p.hero, subheadline: e.target.value },
                      }))
                    }
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm text-white"
                  />
                </label>

                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    Intro Bio ({'{name}'} and {'{location}'} auto-bind)
                  </span>
                  <textarea
                    rows={2}
                    value={site.hero.bioSentence}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        hero: { ...p.hero, bioSentence: e.target.value },
                      }))
                    }
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs leading-relaxed text-white"
                  />
                </label>
              </div>

              {/* Hero Backdrop Mode */}
              <div className="space-y-4 rounded-2xl border border-white/10 bg-[#131318] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono-tech text-[11px] tracking-[0.15em] text-[#e8c07d] uppercase">
                    Hero Backdrop Mode
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        ['reel', 'Cinema Reel (Crossfade)'],
                        ['image', 'Single Photo'],
                        ['video', 'Looping Video'],
                        ['solid', 'Minimal Solid'],
                      ] as Array<[HeroBgMode, string]>
                    ).map(([modeId, label]) => (
                      <button
                        key={modeId}
                        type="button"
                        onClick={() =>
                          commitChange(
                            (p) => ({ ...p, hero: { ...p.hero, bgMode: modeId } }),
                            `Switched Hero mode to ${modeId}`,
                          )
                        }
                        className={clsx(
                          'rounded-full px-3.5 py-1.5 text-xs font-medium',
                          (site.hero.bgMode || 'reel') === modeId
                            ? 'bg-[#e8c07d] font-bold text-[#0a0a0b]'
                            : 'border border-white/12 bg-white/5 text-[#a1a09a]',
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Sliders */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="grid gap-1">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Overlay Darkness: {site.hero.overlayOpacity ?? 68}%
                    </span>
                    <input
                      type="range"
                      min={25}
                      max={92}
                      value={site.hero.overlayOpacity ?? 68}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          hero: { ...p.hero, overlayOpacity: Number(e.target.value) },
                        }))
                      }
                      className="accent-[#e8c07d]"
                    />
                  </label>

                  <label className="grid gap-1">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Monochrome Desaturation: {site.hero.grayscale ?? 10}%
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={site.hero.grayscale ?? 10}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          hero: { ...p.hero, grayscale: Number(e.target.value) },
                        }))
                      }
                      className="accent-[#e8c07d]"
                    />
                  </label>
                </div>

                {(site.hero.bgMode || 'reel') === 'reel' && (
                  <div className="space-y-3 border-t border-white/10 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">
                        Cinema Reel Frames ({(site.hero.reelImages || []).length})
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs hover:bg-white/15">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Upload Reel Frame</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const img = await optimizeAndStoreImage(f, 'hero-reel', 1920, 0.86);
                            commitChange(
                              (p) => ({
                                ...p,
                                hero: {
                                  ...p.hero,
                                  reelImages: [...(p.hero.reelImages || []), img.assetPath],
                                },
                              }),
                              'Added Hero Cinema Reel frame',
                            );
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {(site.hero.reelImages || []).map((src, idx) => (
                        <div
                          key={`${src}-${idx}`}
                          className="relative aspect-[16/10] overflow-hidden rounded-xl border border-white/14 bg-black"
                        >
                          <SmartMediaThumb
                            src={resolveAssetUrl(src)}
                            alt={`Reel frame ${idx + 1}`}
                          />
                          <button
                            type="button"
                            onClick={() =>
                              commitChange((p) => ({
                                ...p,
                                hero: {
                                  ...p.hero,
                                  reelImages: (p.hero.reelImages || []).filter((_, i) => i !== idx),
                                },
                              }))
                            }
                            className="absolute top-1.5 right-1.5 rounded-full bg-black/80 p-1 text-red-400 hover:bg-red-500 hover:text-white"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>

                    {allPortfolioImages.length > 0 && (
                      <details className="rounded-xl border border-white/10 bg-[#0b0b0e] p-3">
                        <summary className="cursor-pointer text-xs font-medium text-[#e8c07d]">
                          + Pick frames from existing portfolio projects
                        </summary>
                        <div className="mt-3 grid max-h-48 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6">
                          {allPortfolioImages.slice(0, 24).map((cand, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                commitChange((p) => ({
                                  ...p,
                                  hero: {
                                    ...p.hero,
                                    reelImages: [
                                      ...new Set([...(p.hero.reelImages || []), cand.src]),
                                    ],
                                  },
                                }))
                              }
                              title={cand.label}
                              className="aspect-[16/10] overflow-hidden rounded-lg border border-white/12 hover:border-[#e8c07d]"
                            >
                              <SmartMediaThumb src={resolveAssetUrl(cand.src)} alt={cand.label} />
                            </button>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                )}

                {site.hero.bgMode === 'video' && (
                  <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#e8c07d] px-4 py-2 text-xs font-bold text-[#0a0a0b] uppercase">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Looping Hero Video (.mp4 / .mov)</span>
                      <input
                        type="file"
                        accept="video/*,.mov"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const vid = await storeVideoAsset(f, 'hero');
                          commitChange(
                            (p) => ({
                              ...p,
                              hero: {
                                ...p.hero,
                                video: vid.assetPath,
                                poster: vid.posterDataUrl || p.hero.poster,
                              },
                            }),
                            'Uploaded Hero background video',
                          );
                        }}
                        className="hidden"
                      />
                    </label>
                    {site.hero.video && (
                      <span className="font-mono-tech text-xs text-[#4ade80]">
                        ✓ {site.hero.video}
                      </span>
                    )}
                  </div>
                )}

                {site.hero.bgMode === 'image' && (
                  <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#e8c07d] px-4 py-2 text-xs font-bold text-[#0a0a0b] uppercase">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Hero Still Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const img = await optimizeAndStoreImage(f, 'hero', 1920, 0.86);
                          commitChange(
                            (p) => ({
                              ...p,
                              hero: { ...p.hero, bgImage: img.assetPath, poster: img.assetPath },
                            }),
                            'Updated Hero background photo',
                          );
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============ ABOUT & TOOLKIT ============ */}
          {activeTab === 'about' && (
            <div className="mx-auto max-w-4xl space-y-6">
              <h1 className="font-display m-0 text-2xl font-bold">About &amp; Toolkit</h1>

              <div className="grid grid-cols-1 gap-6 rounded-2xl border border-white/10 bg-[#131318] p-5 sm:grid-cols-12">
                <div className="space-y-3 sm:col-span-4">
                  <div className="aspect-[4/5] overflow-hidden rounded-xl border border-white/12 bg-black">
                    <SmartMediaThumb
                      src={resolveAssetUrl(site.about.portrait)}
                      alt={site.about.portraitCaption}
                    />
                  </div>
                  <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#e8c07d] px-4 py-2 text-xs font-bold text-[#0a0a0b] uppercase">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload Portrait / Frame</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const img = await optimizeAndStoreImage(f, 'about', 1400, 0.86);
                        commitChange(
                          (p) => ({
                            ...p,
                            about: { ...p.about, portrait: img.assetPath },
                          }),
                          'Updated About portrait',
                        );
                      }}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={site.about.portraitCaption}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        about: { ...p.about, portraitCaption: e.target.value },
                      }))
                    }
                    placeholder="Portrait caption..."
                    className="w-full rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-2 text-xs text-white"
                  />
                </div>

                <div className="space-y-4 sm:col-span-8">
                  <label className="grid gap-1.5">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Section Headline
                    </span>
                    <input
                      type="text"
                      value={site.about.headline}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          about: { ...p.about, headline: e.target.value },
                        }))
                      }
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm text-white"
                    />
                  </label>

                  <label className="grid gap-1.5">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Biography Paragraphs (separate paragraphs with a blank line)
                    </span>
                    <textarea
                      rows={5}
                      value={(site.about.bio || []).join('\n\n')}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          about: {
                            ...p.about,
                            bio: e.target.value
                              .split(/\n\s*\n/)
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        }))
                      }
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-xs leading-relaxed text-white"
                    />
                  </label>

                  <label className="grid gap-1.5">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Creative Approach Quote
                    </span>
                    <textarea
                      rows={2}
                      value={site.about.approach}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          about: { ...p.about, approach: e.target.value },
                        }))
                      }
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                    />
                  </label>

                  <label className="grid gap-1.5">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Capabilities &amp; Gear Tags (1 per line)
                    </span>
                    <textarea
                      rows={5}
                      value={(site.about.skills || []).join('\n')}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          about: {
                            ...p.about,
                            skills: e.target.value
                              .split('\n')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        }))
                      }
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ============ EXPERIENCE & CREDENTIALS ============ */}
          {activeTab === 'experience' && (
            <div className="mx-auto max-w-4xl space-y-8">
              <div>
                <h1 className="font-display m-0 text-2xl font-bold">
                  Experience &amp; Verified Credentials
                </h1>
                <p className="m-0 mt-1 text-xs text-[#8c8a84]">
                  Manage your production timeline, creative roles, and technical credentials shown on
                  the public portfolio and printable Studio Dossier.
                </p>
              </div>

              {/* Part 1: Experience Timeline */}
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display m-0 text-lg font-bold text-white">
                    Production &amp; Creative Timeline
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      commitChange(
                        (p) => ({
                          ...p,
                          experience: [
                            {
                              id: `exp-${Date.now().toString(36)}`,
                              period: '2026 — Present',
                              role: 'New Creative Role',
                              organization: 'Production / Client / Studio',
                              location: 'Philippines',
                              type: 'Production',
                              current: true,
                              summary: 'Describe your role, creative scope, and impact.',
                              highlights: ['Key production milestone or deliverable'],
                            },
                            ...getResolvedExperience(p),
                          ],
                        }),
                        'Added experience entry',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#e8c07d] px-4 py-1.5 text-xs font-bold text-[#0a0a0b] uppercase hover:opacity-90"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Role</span>
                  </button>
                </div>

                {getResolvedExperience(site).map((exp, idx) => (
                  <div
                    key={exp.id || idx}
                    className="space-y-3 rounded-2xl border border-white/10 bg-[#131318] p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tech text-[10.5px] text-[#e8c07d] uppercase">
                        Role #{idx + 1}
                      </span>
                      <div className="flex items-center gap-3">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#d4d1ca]">
                          <input
                            type="checkbox"
                            checked={Boolean(exp.current)}
                            onChange={(e) =>
                              commitChange((p) => {
                                const list = [...getResolvedExperience(p)];
                                list[idx] = { ...list[idx], current: e.target.checked };
                                return { ...p, experience: list };
                              })
                            }
                            className="accent-[#e8c07d]"
                          />
                          <span>Active / Current</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            commitChange(
                              (p) => ({
                                ...p,
                                experience: getResolvedExperience(p).filter((_, i) => i !== idx),
                              }),
                              `Removed role "${exp.role}"`,
                            )
                          }
                          className="rounded-lg p-1.5 text-red-400 hover:bg-red-500/15"
                          title="Delete role"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) =>
                          commitChange((p) => {
                            const list = [...getResolvedExperience(p)];
                            list[idx] = { ...list[idx], role: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                        placeholder="Role Title (e.g. Lead Photographer & Editor)"
                        className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm font-bold text-white"
                      />
                      <input
                        type="text"
                        value={exp.organization}
                        onChange={(e) =>
                          commitChange((p) => {
                            const list = [...getResolvedExperience(p)];
                            list[idx] = { ...list[idx], organization: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                        placeholder="Studio / Organization / Production"
                        className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={exp.period}
                        onChange={(e) =>
                          commitChange((p) => {
                            const list = [...getResolvedExperience(p)];
                            list[idx] = { ...list[idx], period: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                        placeholder="Period (e.g. 2024 — Present)"
                        className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={exp.location || ''}
                        onChange={(e) =>
                          commitChange((p) => {
                            const list = [...getResolvedExperience(p)];
                            list[idx] = { ...list[idx], location: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                        placeholder="Location (e.g. Metro Manila)"
                        className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={exp.type || ''}
                        onChange={(e) =>
                          commitChange((p) => {
                            const list = [...getResolvedExperience(p)];
                            list[idx] = { ...list[idx], type: e.target.value };
                            return { ...p, experience: list };
                          })
                        }
                        placeholder="Tag (e.g. Live Event Stills)"
                        className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                      />
                    </div>

                    <textarea
                      rows={2}
                      value={exp.summary}
                      onChange={(e) =>
                        commitChange((p) => {
                          const list = [...getResolvedExperience(p)];
                          list[idx] = { ...list[idx], summary: e.target.value };
                          return { ...p, experience: list };
                        })
                      }
                      placeholder="Role summary"
                      className="w-full rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                    />

                    <label className="grid gap-1">
                      <span className="font-mono-tech text-[10px] text-[#8c8a84] uppercase">
                        Key Highlights (one per line)
                      </span>
                      <textarea
                        rows={3}
                        value={(exp.highlights || []).join('\n')}
                        onChange={(e) =>
                          commitChange((p) => {
                            const list = [...getResolvedExperience(p)];
                            list[idx] = {
                              ...list[idx],
                              highlights: e.target.value
                                .split('\n')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            };
                            return { ...p, experience: list };
                          })
                        }
                        className="w-full rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                      />
                    </label>
                  </div>
                ))}
              </div>

              {/* Part 2: Verified Credentials */}
              <div className="space-y-4 border-t border-white/10 pt-6">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display m-0 text-lg font-bold text-white">
                    Verified Credentials &amp; Proficiency
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      commitChange(
                        (p) => ({
                          ...p,
                          credentials: [
                            {
                              id: `cred-${Date.now().toString(36)}`,
                              title: 'New Credential or Certification',
                              issuer: 'Issuing Organization / Pipeline',
                              year: '2026',
                              category: 'Photography',
                              badge: 'Verified',
                              proficiency: 92,
                              detail: 'Key tools, methodology, or certification scope.',
                            },
                            ...getResolvedCredentials(p),
                          ],
                        }),
                        'Added credential entry',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#e8c07d]/50 bg-[#e8c07d]/15 px-4 py-1.5 text-xs font-bold text-[#e8c07d] uppercase hover:bg-[#e8c07d] hover:text-[#0a0a0b]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Credential</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {getResolvedCredentials(site).map((cred, idx) => (
                    <div
                      key={cred.id || idx}
                      className="space-y-2.5 rounded-2xl border border-white/10 bg-[#131318] p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] text-[#e8c07d] uppercase">
                          Credential #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            commitChange(
                              (p) => ({
                                ...p,
                                credentials: getResolvedCredentials(p).filter((_, i) => i !== idx),
                              }),
                              `Removed credential "${cred.title}"`,
                            )
                          }
                          className="rounded-lg p-1 text-red-400 hover:bg-red-500/15"
                          title="Delete credential"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={cred.title}
                        onChange={(e) =>
                          commitChange((p) => {
                            const list = [...getResolvedCredentials(p)];
                            list[idx] = { ...list[idx], title: e.target.value };
                            return { ...p, credentials: list };
                          })
                        }
                        placeholder="Credential / Skill Title"
                        className="w-full rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-2 text-xs font-bold text-white"
                      />

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={cred.issuer}
                          onChange={(e) =>
                            commitChange((p) => {
                              const list = [...getResolvedCredentials(p)];
                              list[idx] = { ...list[idx], issuer: e.target.value };
                              return { ...p, credentials: list };
                            })
                          }
                          placeholder="Issuer / Tool"
                          className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={cred.category}
                          onChange={(e) =>
                            commitChange((p) => {
                              const list = [...getResolvedCredentials(p)];
                              list[idx] = { ...list[idx], category: e.target.value };
                              return { ...p, credentials: list };
                            })
                          }
                          placeholder="Category (e.g. Color & Post)"
                          className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-1.5 text-xs text-white"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={cred.year}
                          onChange={(e) =>
                            commitChange((p) => {
                              const list = [...getResolvedCredentials(p)];
                              list[idx] = { ...list[idx], year: e.target.value };
                              return { ...p, credentials: list };
                            })
                          }
                          placeholder="Year / Status"
                          className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          type="text"
                          value={cred.badge || ''}
                          onChange={(e) =>
                            commitChange((p) => {
                              const list = [...getResolvedCredentials(p)];
                              list[idx] = { ...list[idx], badge: e.target.value };
                              return { ...p, credentials: list };
                            })
                          }
                          placeholder="Badge (e.g. Verified)"
                          className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-1.5 text-xs text-white"
                        />
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={cred.proficiency ?? 90}
                          onChange={(e) =>
                            commitChange((p) => {
                              const list = [...getResolvedCredentials(p)];
                              list[idx] = {
                                ...list[idx],
                                proficiency: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                              };
                              return { ...p, credentials: list };
                            })
                          }
                          title="Proficiency % (0–100)"
                          className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-1.5 text-xs text-white"
                        />
                      </div>

                      <textarea
                        rows={2}
                        value={cred.detail || ''}
                        onChange={(e) =>
                          commitChange((p) => {
                            const list = [...getResolvedCredentials(p)];
                            list[idx] = { ...list[idx], detail: e.target.value };
                            return { ...p, credentials: list };
                          })
                        }
                        placeholder="Details & methodology"
                        className="w-full rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-1.5 text-xs text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============ SERVICES ============ */}
          {activeTab === 'services' && (
            <div className="mx-auto max-w-4xl space-y-5">
              <h1 className="font-display m-0 text-2xl font-bold">Creative Services</h1>
              <div className="space-y-4">
                {(site.services || []).map((srv, idx) => (
                  <div
                    key={srv.id || idx}
                    className="grid gap-3 rounded-2xl border border-white/10 bg-[#131318] p-5"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        value={srv.title}
                        onChange={(e) =>
                          commitChange((p) => {
                            const next = [...p.services];
                            next[idx] = { ...next[idx], title: e.target.value };
                            return { ...p, services: next };
                          })
                        }
                        placeholder="Service Title"
                        className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm font-bold text-white"
                      />
                      <input
                        type="text"
                        value={srv.subtitle}
                        onChange={(e) =>
                          commitChange((p) => {
                            const next = [...p.services];
                            next[idx] = { ...next[idx], subtitle: e.target.value };
                            return { ...p, services: next };
                          })
                        }
                        placeholder="Subtitle"
                        className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white sm:col-span-2"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={srv.description}
                      onChange={(e) =>
                        commitChange((p) => {
                          const next = [...p.services];
                          next[idx] = { ...next[idx], description: e.target.value };
                          return { ...p, services: next };
                        })
                      }
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                    />
                    <textarea
                      rows={3}
                      value={(srv.deliverables || []).join('\n')}
                      onChange={(e) =>
                        commitChange((p) => {
                          const next = [...p.services];
                          next[idx] = {
                            ...next[idx],
                            deliverables: e.target.value
                              .split('\n')
                              .map((l) => l.trim())
                              .filter(Boolean),
                          };
                          return { ...p, services: next };
                        })
                      }
                      placeholder="Deliverables (1 per line)"
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============ CONTACT & SOCIALS ============ */}
          {activeTab === 'contact' && (
            <div className="mx-auto max-w-4xl space-y-5">
              <h1 className="font-display m-0 text-2xl font-bold">Contact &amp; Socials</h1>
              <div className="space-y-4 rounded-2xl border border-white/10 bg-[#131318] p-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Booking Email
                    </span>
                    <input
                      type="email"
                      value={site.contact.email}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          contact: { ...p.contact, email: e.target.value },
                        }))
                      }
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm text-white"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Section Headline
                    </span>
                    <input
                      type="text"
                      value={site.contact.headline}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          contact: { ...p.contact, headline: e.target.value },
                        }))
                      }
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-sm text-white"
                    />
                  </label>
                </div>

                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    Invitation Copy
                  </span>
                  <textarea
                    rows={2}
                    value={site.contact.invitation}
                    onChange={(e) =>
                      commitChange((p) => ({
                        ...p,
                        contact: { ...p.contact, invitation: e.target.value },
                      }))
                    }
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2 text-xs text-white"
                  />
                </label>

                <div className="space-y-2.5 border-t border-white/10 pt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tech text-[10.5px] text-[#e8c07d] uppercase">
                      Social Links
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        commitChange((p) => ({
                          ...p,
                          contact: {
                            ...p.contact,
                            socials: [...(p.contact.socials || []), { label: 'Vimeo', url: 'https://' }],
                          },
                        }))
                      }
                      className="rounded-full bg-white/10 px-3 py-1 text-xs hover:bg-white/15"
                    >
                      + Add Social
                    </button>
                  </div>
                  {(site.contact.socials || []).map((soc, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={soc.label}
                        onChange={(e) =>
                          commitChange((p) => {
                            const next = [...p.contact.socials];
                            next[i] = { ...next[i], label: e.target.value };
                            return { ...p, contact: { ...p.contact, socials: next } };
                          })
                        }
                        placeholder="Label (e.g. Instagram)"
                        className="w-40 rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-2 text-xs text-white"
                      />
                      <input
                        type="url"
                        value={soc.url}
                        onChange={(e) =>
                          commitChange((p) => {
                            const next = [...p.contact.socials];
                            next[i] = { ...next[i], url: e.target.value };
                            return { ...p, contact: { ...p.contact, socials: next } };
                          })
                        }
                        placeholder="https://..."
                        className="flex-1 rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-2 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          commitChange((p) => ({
                            ...p,
                            contact: {
                              ...p.contact,
                              socials: p.contact.socials.filter((_, idx) => idx !== i),
                            },
                          }))
                        }
                        className="rounded-lg p-2 text-red-400 hover:bg-red-500/15"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ============ MEDIA ASSET INSPECTOR ============ */}
          {activeTab === 'media' && (
            <div className="mx-auto max-w-5xl space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display m-0 text-2xl font-bold">
                    Media Library &amp; Asset Inspector
                  </h1>
                  <p className="m-0 mt-1 text-xs text-[#8c8a84]">
                    Browse all {allMediaAssets.length} photographs and films across {site.work.length}{' '}
                    projects. Copy asset paths or jump straight into any project editor.
                  </p>
                </div>
                <input
                  type="search"
                  value={mediaSearch}
                  onChange={(e) => setMediaSearch(e.target.value)}
                  placeholder="Filter by project, caption, or filename..."
                  className="w-64 rounded-full border border-white/14 bg-[#131318] px-4 py-2 text-xs text-white placeholder:text-[#787670] focus:border-[#e8c07d] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
                {allMediaAssets
                  .filter((asset) => {
                    const q = mediaSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      asset.projectTitle.toLowerCase().includes(q) ||
                      asset.src.toLowerCase().includes(q) ||
                      asset.caption.toLowerCase().includes(q) ||
                      asset.projectCategory.toLowerCase().includes(q)
                    );
                  })
                  .map((asset) => {
                    const thumbSrc =
                      asset.type === 'video'
                        ? resolveAssetUrl(asset.poster || '')
                        : resolveAssetUrl(asset.src);
                    return (
                      <div
                        key={asset.key}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131318] transition-colors hover:border-[#e8c07d]/50"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                          <SmartMediaThumb src={thumbSrc} alt={asset.projectTitle} />
                          <span className="font-mono-tech absolute top-2 left-2 rounded-full border border-white/15 bg-black/75 px-2 py-0.5 text-[9.5px] text-[#e8c07d] uppercase backdrop-blur-md">
                            {asset.type} · #{asset.slideIdx + 1}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                          <div>
                            <p className="font-display m-0 truncate text-xs font-bold text-white">
                              {asset.projectTitle}
                            </p>
                            <p className="font-mono-tech m-0 mt-0.5 truncate text-[10px] text-[#8c8a84]">
                              {asset.src}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 border-t border-white/8 pt-2">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(asset.src);
                                  showToast(`Copied path: ${asset.src}`);
                                } catch {
                                  // ignore
                                }
                              }}
                              className="font-mono-tech inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/12 bg-white/5 px-2 py-1 text-[10px] text-[#d4d1ca] hover:border-[#e8c07d] hover:text-[#e8c07d]"
                            >
                              <Copy className="h-3 w-3" />
                              <span>Copy Path</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingIndex(asset.projectIdx)}
                              className="font-mono-tech inline-flex items-center justify-center gap-1 rounded-lg border border-[#e8c07d]/35 bg-[#e8c07d]/10 px-2.5 py-1 text-[10px] font-semibold text-[#e8c07d] hover:bg-[#e8c07d] hover:text-[#0a0a0b]"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {/* ============ APPEARANCE & THEME ============ */}
          {activeTab === 'appearance' && (
            <div className="mx-auto max-w-4xl space-y-6">
              <h1 className="font-display m-0 text-2xl font-bold">
                Theme, Motion &amp; Experience Studio
              </h1>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {THEME_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      commitChange(
                        (p) => ({
                          ...p,
                          theme: {
                            bg: preset.bg,
                            bgCharcoal: preset.bgCharcoal,
                            text: preset.text,
                            neutral: preset.neutral,
                            accent: preset.accent,
                          },
                        }),
                        `Applied theme preset: ${preset.name}`,
                      )
                    }
                    className="flex items-center justify-between rounded-2xl border border-white/12 bg-[#131318] p-4 text-left hover:border-[#e8c07d]"
                  >
                    <div>
                      <p className="font-display m-0 text-sm font-bold text-white">
                        {preset.name}
                      </p>
                      <span className="font-mono-tech text-[10px] text-[#8c8a84]">
                        {preset.bg} · {preset.accent}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[preset.bg, preset.bgCharcoal, preset.accent, preset.text].map((hex) => (
                        <span
                          key={hex}
                          style={{ background: hex }}
                          className="h-6 w-6 rounded-full border border-white/20"
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-[#131318] p-5 sm:grid-cols-5">
                {(
                  [
                    ['bg', 'Background'],
                    ['bgCharcoal', 'Charcoal Surface'],
                    ['text', 'Primary Text'],
                    ['neutral', 'Neutral Ink'],
                    ['accent', 'Accent Gold'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="grid gap-1.5">
                    <span className="font-mono-tech text-[10px] text-[#a1a09a] uppercase">
                      {label}
                    </span>
                    <input
                      type="color"
                      value={site.theme?.[key] || '#e8c07d'}
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          theme: { ...p.theme, [key]: e.target.value },
                        }))
                      }
                      className="h-10 w-full cursor-pointer rounded-lg border border-white/14 bg-transparent"
                    />
                  </label>
                ))}
              </div>

              {/* Motion & Studio Experience Configuration */}
              <div className="space-y-4 rounded-2xl border border-white/10 bg-[#131318] p-5">
                <div>
                  <h2 className="font-display m-0 text-base font-bold text-white">
                    Scroll Choreography &amp; Cinema Controls
                  </h2>
                  <p className="m-0 mt-0.5 text-xs text-[#8c8a84]">
                    Configure scroll-linked animations, the editorial manifesto quote, default 35mm
                    film grain, and the custom reticle cursor.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {(
                    [
                      [
                        'enableScrollRail',
                        '24fps SMPTE Scroll Rail',
                        site.motionConfig?.enableScrollRail !== false,
                      ],
                      [
                        'enableManifesto',
                        'Editorial Manifesto Section',
                        site.motionConfig?.enableManifesto !== false,
                      ],
                      [
                        'enableCustomCursor',
                        'Cinema Reticle Cursor',
                        site.motionConfig?.enableCustomCursor !== false,
                      ],
                    ] as const
                  ).map(([field, label, checked]) => (
                    <label
                      key={field}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0c0c10] px-3.5 py-3"
                    >
                      <span className="text-xs font-medium text-[#e4e2dc]">{label}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          commitChange(
                            (p) => ({
                              ...p,
                              motionConfig: {
                                enableScrollRail: p.motionConfig?.enableScrollRail ?? true,
                                enableManifesto: p.motionConfig?.enableManifesto ?? true,
                                manifestoQuote: p.motionConfig?.manifestoQuote ?? '',
                                filmGrain: p.motionConfig?.filmGrain ?? 'subtle',
                                enableCustomCursor: p.motionConfig?.enableCustomCursor ?? true,
                                [field]: e.target.checked,
                              },
                            }),
                            `Updated ${label}`,
                          )
                        }
                        className="h-4 w-4 accent-[#e8c07d]"
                      />
                    </label>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="grid gap-1.5 sm:col-span-2">
                    <span className="font-mono-tech text-[10px] text-[#a1a09a] uppercase">
                      Editorial Manifesto Quote
                    </span>
                    <textarea
                      rows={2}
                      value={
                        site.motionConfig?.manifestoQuote ??
                        'Every frame holds a pulse — sculpted with deliberate shadow, kinetic rhythm, and honest human light so fleeting moments endure like cinema.'
                      }
                      onChange={(e) =>
                        commitChange((p) => ({
                          ...p,
                          motionConfig: {
                            enableScrollRail: p.motionConfig?.enableScrollRail ?? true,
                            enableManifesto: p.motionConfig?.enableManifesto ?? true,
                            filmGrain: p.motionConfig?.filmGrain ?? 'subtle',
                            enableCustomCursor: p.motionConfig?.enableCustomCursor ?? true,
                            manifestoQuote: e.target.value,
                          },
                        }))
                      }
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-xs leading-relaxed text-white"
                    />
                  </label>

                  <label className="grid gap-1.5">
                    <span className="font-mono-tech text-[10px] text-[#a1a09a] uppercase">
                      Default 35mm Film Grain
                    </span>
                    <select
                      value={site.motionConfig?.filmGrain ?? 'subtle'}
                      onChange={(e) =>
                        commitChange(
                          (p) => ({
                            ...p,
                            motionConfig: {
                              enableScrollRail: p.motionConfig?.enableScrollRail ?? true,
                              enableManifesto: p.motionConfig?.enableManifesto ?? true,
                              manifestoQuote: p.motionConfig?.manifestoQuote ?? '',
                              enableCustomCursor: p.motionConfig?.enableCustomCursor ?? true,
                              filmGrain: e.target.value as 'off' | 'subtle' | 'heavy',
                            },
                          }),
                          'Changed default film grain',
                        )
                      }
                      className="h-10 rounded-xl border border-white/14 bg-[#0a0a0d] px-3 text-xs text-white"
                    >
                      <option value="off">Off (Digital Clean)</option>
                      <option value="subtle">Subtle (Kodak 5219 Fine)</option>
                      <option value="heavy">Heavy (16mm Halide Texture)</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ============ PUBLISH & SECURITY ============ */}
          {activeTab === 'publish' && (
            <div className="mx-auto max-w-4xl space-y-6">
              <div>
                <h1 className="font-display m-0 text-2xl font-bold">
                  Atomic GitHub Publish &amp; Backup
                </h1>
                <p className="m-0 mt-1 text-xs text-[#8c8a84]">
                  Commits all new WebP photos, videos, and{' '}
                  <code className="text-[#d4d1ca]">public/data/site.json</code> in a{' '}
                  <strong className="text-white">single atomic Git commit</strong> so Vercel builds
                  and deploys once in ~15 seconds.
                </p>
              </div>

              <div className="space-y-4 rounded-2xl border border-[#e8c07d]/30 bg-[#131318] p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <label className="grid gap-1.5 sm:col-span-2">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      GitHub Repository (owner/repo)
                    </span>
                    <input
                      type="text"
                      value={ghRepo}
                      onChange={(e) => setGhRepo(e.target.value)}
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-sm text-white"
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                      Branch
                    </span>
                    <input
                      type="text"
                      value={ghBranch}
                      onChange={(e) => setGhBranch(e.target.value)}
                      className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-sm text-white"
                    />
                  </label>
                </div>

                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    GitHub Personal Access Token (stored only in your browser localStorage)
                  </span>
                  <input
                    type="password"
                    value={ghToken}
                    onChange={(e) => {
                      setGhToken(e.target.value);
                      try {
                        localStorage.setItem(STORAGE_KEYS.ghToken, e.target.value.trim());
                      } catch {
                        // ignore
                      }
                    }}
                    placeholder="ghp_... or github_pat_..."
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-sm text-white"
                  />
                </label>

                <label className="grid gap-1.5">
                  <span className="font-mono-tech text-[10.5px] text-[#a1a09a] uppercase">
                    Commit Message
                  </span>
                  <input
                    type="text"
                    value={ghCommitMsg}
                    onChange={(e) => setGhCommitMsg(e.target.value)}
                    className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-sm text-white"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <button
                    type="button"
                    disabled={publishing}
                    onClick={handleAtomicPublish}
                    className="inline-flex items-center gap-2 rounded-full bg-[#e8c07d] px-7 py-3 text-xs font-bold tracking-wider text-[#0a0a0b] uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
                  >
                    <CloudUpload className="h-4 w-4" />
                    <span>{publishing ? 'Publishing Atomically...' : 'Publish Live to GitHub'}</span>
                  </button>

                  {lastCommitUrl && (
                    <a
                      href={lastCommitUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[#4ade80] underline"
                    >
                      <span>View Commit on GitHub</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>

                {publishStatus && (
                  <p className="font-mono-tech m-0 text-xs text-[#e8c07d]">{publishStatus}</p>
                )}

                {publishItems.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-white/10 bg-[#0a0a0d] p-3">
                    {publishItems.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3 text-xs">
                        <span className="truncate text-[#d4d1ca]">
                          [{it.kind}] {it.name}{' '}
                          <span className="text-[#8c8a84]">({formatBytes(it.sizeBytes)})</span>
                        </span>
                        <span
                          className={clsx(
                            'font-mono-tech shrink-0 text-[11px]',
                            it.state === 'done'
                              ? 'text-[#4ade80]'
                              : it.state === 'error'
                                ? 'text-red-400'
                                : 'text-[#e8c07d]',
                          )}
                        >
                          {it.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* JSON Backup & Local Passcode */}
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="space-y-3 rounded-2xl border border-white/10 bg-[#131318] p-5">
                  <h2 className="font-display m-0 text-base font-bold">JSON Snapshot Backup</h2>
                  <p className="m-0 text-xs text-[#8c8a84]">
                    Export or restore your complete <code className="text-white">site.json</code>{' '}
                    configuration.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleExportJson}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/16 bg-white/6 px-4 py-2 text-xs text-white hover:bg-white/12"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export site.json</span>
                    </button>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/16 bg-white/6 px-4 py-2 text-xs text-white hover:bg-white/12">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Import site.json</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={(e) => handleImportJson(e.target.files)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-3 rounded-2xl border border-white/10 bg-[#131318] p-5">
                  <div className="flex items-center gap-2">
                    <Lock className="h-4 w-4 text-[#e8c07d]" />
                    <h2 className="font-display m-0 text-base font-bold">
                      Authenticated Studio Session
                    </h2>
                  </div>
                  <p className="m-0 text-xs text-[#8c8a84]">
                    Signed in as <strong className="text-white">{authUser}</strong> (salted SHA-256
                    credential protection).
                  </p>
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex items-center gap-2 rounded-full border border-red-400/35 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Lock &amp; Sign Out Now</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* Right Split Live Preview Pane */}
        {splitPreview && (
          <aside className="hidden w-[46%] shrink-0 flex-col border-l border-white/12 bg-[#070709] xl:flex">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
              <span className="font-mono-tech text-[10px] tracking-[0.16em] text-[#e8c07d] uppercase">
                Live Interactive Preview
              </span>
              <div className="flex items-center gap-1">
                {(
                  [
                    ['desktop', <Laptop key="d" className="h-3.5 w-3.5" />],
                    ['tablet', <Tablet key="t" className="h-3.5 w-3.5" />],
                    ['mobile', <Smartphone key="m" className="h-3.5 w-3.5" />],
                  ] as const
                ).map(([dev, icon]) => (
                  <button
                    key={dev}
                    type="button"
                    onClick={() => setPreviewDevice(dev)}
                    className={clsx(
                      'rounded-lg p-1.5',
                      previewDevice === dev
                        ? 'bg-[#e8c07d] text-[#0a0a0b]'
                        : 'text-[#8c8a84] hover:text-white',
                    )}
                  >
                    {icon}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid flex-1 place-items-center overflow-hidden p-3">
              <iframe
                ref={previewIframeRef}
                src="/?preview=1"
                title="Live Portfolio Preview"
                onLoad={() => {
                  previewIframeRef.current?.contentWindow?.postMessage(
                    { type: 'URI_CMS_PREVIEW', payload: site },
                    '*',
                  );
                }}
                className={clsx(
                  'h-full rounded-xl border border-white/12 bg-black shadow-2xl transition-all duration-300',
                  previewDevice === 'desktop'
                    ? 'w-full'
                    : previewDevice === 'tablet'
                      ? 'w-[768px] max-w-full'
                      : 'w-[390px] max-w-full',
                )}
              />
            </div>
          </aside>
        )}
      </div>

      {/* Project Editor Modal */}
      {editingIndex !== null && (
        <ProjectEditorModal
          initialItem={editingIndex === 'new' ? null : site.work[editingIndex] || null}
          onClose={() => setEditingIndex(null)}
          onSave={(savedItem) => {
            if (editingIndex === 'new') {
              commitChange(
                (prev) => ({ ...prev, work: [savedItem, ...prev.work] }),
                `Added project "${savedItem.title}"`,
              );
              showToast(`Added "${savedItem.title}"`);
            } else {
              const targetIdx = editingIndex;
              commitChange((prev) => {
                const next = [...prev.work];
                next[targetIdx] = savedItem;
                return { ...prev, work: next };
              }, `Updated project "${savedItem.title}"`);
              showToast(`Updated "${savedItem.title}"`);
            }
            setEditingIndex(null);
          }}
        />
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed right-5 bottom-16 z-[160] rounded-full border border-[#e8c07d]/45 bg-[#131318]/95 px-5 py-2.5 text-xs font-medium text-[#f5f4f0] shadow-2xl backdrop-blur-xl lg:bottom-5">
          ✓ {toastMsg}
        </div>
      )}
    </div>
  );
};
