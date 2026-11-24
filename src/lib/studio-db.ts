import type { ActivityEntry, SiteData, StoredMediaBlob } from '@/types/site';

export const STORAGE_KEYS = {
  siteData: 'uri_visuals_site_data',
  siteMeta: 'uri_visuals_site_meta',
  colorScheme: 'uri_visuals_color_scheme',
  activityLog: 'uri_visuals_activity_log',
  ghToken: 'uri_visuals_gh_token',
  ghRepo: 'uri_visuals_gh_repo',
  adminPin: 'uri_visuals_admin_pin',
  introSeenSession: 'uri_visuals_intro_seen_v2',
} as const;

const IDB_NAME = 'uri_visuals_studio_db';
const IDB_STORE = 'kv';
const IDB_MEDIA_STORE = 'media';
const IDB_KEY = 'site_data';

export interface StudioDraftRecord {
  data: SiteData;
  updatedAt: number;
  baseFingerprint: string;
}

const localBlobUrlCache = new Map<string, string>();

export function computeSiteFingerprint(site: SiteData | null | undefined): string {
  if (!site || typeof site !== 'object') return '';
  const parts = [
    site._publishedAt || '',
    site.tabTitle || '',
    site.shortName || '',
    site.name || '',
    site.location || '',
    (site.roles || []).join('|'),
    site.hero?.headline || '',
    site.hero?.subheadline || '',
    site.hero?.bgMode || '',
    (site.hero?.reelImages || []).join(','),
    site.hero?.bgImage || '',
    site.hero?.video || '',
    site.hero?.overlayOpacity ?? '',
    site.hero?.grayscale ?? '',
    site.about?.portrait || '',
    site.about?.headline || '',
    JSON.stringify(site.theme || {}),
    (site.work || [])
      .map((w) => {
        const g = Array.isArray(w.gallery) ? w.gallery : [];
        return `${w.id}|${w.title}|${w.category}|${w.tag}|${w.size || ''}|${w.hidden ? 1 : 0}|${w.coverIndex ?? 0}|${g.length}`;
      })
      .join(';;'),
  ].join('||');

  let h = 2166136261;
  for (let i = 0; i < parts.length; i++) {
    h ^= parts.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `${(h >>> 0).toString(36)}_${parts.length}`;
}

export function openStudioDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null);
    const req = indexedDB.open(IDB_NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      if (!db.objectStoreNames.contains(IDB_MEDIA_STORE)) db.createObjectStore(IDB_MEDIA_STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

export async function readStudioDraft(): Promise<StudioDraftRecord | null> {
  const db = await openStudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve((req.result as StudioDraftRecord) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function writeStudioDraft(record: StudioDraftRecord): Promise<void> {
  const db = await openStudioDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(record, IDB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  try {
    localStorage.setItem(
      STORAGE_KEYS.siteMeta,
      JSON.stringify({
        updatedAt: record.updatedAt,
        baseFingerprint: record.baseFingerprint,
      }),
    );
  } catch {
    // ignore storage quota errors
  }
  notifyStudioSync('URI_CMS_SYNC');
}

export async function clearStudioDraft(): Promise<void> {
  const db = await openStudioDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(IDB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  try {
    localStorage.removeItem(STORAGE_KEYS.siteData);
    localStorage.removeItem(STORAGE_KEYS.siteMeta);
  } catch {
    // ignore
  }
  notifyStudioSync('URI_CMS_RESET');
}

export async function saveMediaBlob(assetPath: string, record: StoredMediaBlob): Promise<string> {
  const cleanPath = assetPath.replace(/^\/+/, '');
  const db = await openStudioDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_MEDIA_STORE, 'readwrite');
        tx.objectStore(IDB_MEDIA_STORE).put(record, cleanPath);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  const prev = localBlobUrlCache.get(cleanPath);
  if (prev) URL.revokeObjectURL(prev);
  const objUrl = URL.createObjectURL(record.blob);
  localBlobUrlCache.set(cleanPath, objUrl);
  return objUrl;
}

export async function readMediaBlob(assetPath: string): Promise<StoredMediaBlob | null> {
  const cleanPath = assetPath.replace(/^\/+/, '');
  const db = await openStudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_MEDIA_STORE, 'readonly');
      const req = tx.objectStore(IDB_MEDIA_STORE).get(cleanPath);
      req.onsuccess = () => resolve((req.result as StoredMediaBlob) || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function collectSiteAssetPaths(site: SiteData): string[] {
  const set = new Set<string>();
  const check = (val?: string) => {
    if (!val || typeof val !== 'string') return;
    const clean = val.replace(/^\/+/, '');
    if (clean.startsWith('assets/uploads/')) set.add(clean);
  };
  check(site.hero?.video);
  check(site.hero?.bgImage);
  check(site.hero?.poster);
  (site.hero?.reelImages || []).forEach(check);
  check(site.about?.portrait);
  (site.work || []).forEach((w) => {
    check(w.src);
    check(w.poster);
    check(w.beforeSrc);
    check(w.afterSrc);
    (w.gallery || []).forEach((s) => {
      check(s.src);
      check(s.poster);
    });
  });
  return [...set];
}

export async function preloadLocalMediaUrls(site: SiteData): Promise<void> {
  const paths = collectSiteAssetPaths(site).filter((p) => !localBlobUrlCache.has(p));
  if (!paths.length) return;
  await Promise.all(
    paths.map(async (p) => {
      const rec = await readMediaBlob(p);
      if (rec?.blob) {
        localBlobUrlCache.set(p, URL.createObjectURL(rec.blob));
      }
    }),
  );
}

export function resolveAssetUrl(src?: string): string {
  if (!src) return '';
  if (
    src.startsWith('data:') ||
    src.startsWith('blob:') ||
    src.startsWith('http://') ||
    src.startsWith('https://')
  ) {
    return src;
  }
  const clean = src.replace(/^\/+/, '');
  const localBlob = localBlobUrlCache.get(clean);
  if (localBlob) return localBlob;
  return `/${clean}`;
}

export function notifyStudioSync(type: 'URI_CMS_SYNC' | 'URI_CMS_RESET'): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel('uri_visuals_sync');
      ch.postMessage({ type, updatedAt: Date.now() });
      ch.close();
    }
  } catch {
    // ignore
  }
}

export function readActivityLog(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.activityLog);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, idx) => {
      const numericAt = Number(item.at ?? item.timestamp);
      const hasValidAt = Number.isFinite(numericAt) && numericAt > 0;
      const legacyLabel =
        typeof item.time === 'string' && item.time.trim() ? item.time.trim() : undefined;
      return {
        id: item.id || `act-${idx}`,
        text: String(item.text || item.msg || ''),
        at: hasValidAt ? numericAt : Date.now(),
        timeLabel: legacyLabel,
      };
    });
  } catch {
    return [];
  }
}

export function appendActivityLog(text: string): ActivityEntry[] {
  const next: ActivityEntry[] = [
    { id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text, at: Date.now() },
    ...readActivityLog(),
  ].slice(0, 30);
  try {
    localStorage.setItem(STORAGE_KEYS.activityLog, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearActivityLog(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.activityLog);
  } catch {
    // ignore
  }
}

export async function fetchLiveSiteData(): Promise<SiteData> {
  const res = await fetch(`/data/site.json?_t=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Failed to load portfolio data (HTTP ${res.status})`);
  }
  return (await res.json()) as SiteData;
}
