import type { GallerySlide, WorkItem } from '@/types/site';
import { resolveAssetUrl, saveMediaBlob } from './studio-db';

export const VIDEO_PLACEHOLDER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500"><defs><radialGradient id="g" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#221e18"/><stop offset="100%" stop-color="#0b0b0d"/></radialGradient></defs><rect width="800" height="500" fill="url(#g)"/><circle cx="400" cy="250" r="46" fill="none" stroke="#e8c07d" stroke-opacity="0.5" stroke-width="2"/><polygon points="390,232 422,250 390,268" fill="#e8c07d" fill-opacity="0.85"/></svg>`,
  );

export function isVideoPath(src = ''): boolean {
  return /\.(mov|mp4|webm|m4v|ogv)(\?.*)?$/i.test(src);
}

export function isVideoFile(file: File): boolean {
  return file.type.startsWith('video/') || /\.(mov|mp4|webm|m4v|ogv)$/i.test(file.name);
}

export function parseVimeo(url = ''): { id: string; hash: string } | null {
  const m = String(url || '').match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-f0-9]+))?/i);
  if (!m) return null;
  const hParam = (String(url || '').match(/[?&]h=([a-f0-9]+)/i) || [])[1];
  return { id: m[1], hash: m[2] || hParam || '' };
}

export function parseYouTube(url = ''): { id: string; isShorts: boolean } | null {
  const m = String(url || '').match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/i,
  );
  if (!m) return null;
  return { id: m[1], isShorts: /youtube\.com\/shorts\//i.test(url) };
}

export interface VimeoMeta {
  ratio: number;
  thumb: string;
  fallbackThumb: string;
  title?: string;
  duration?: number;
}

const vimeoCache = new Map<string, Promise<VimeoMeta | null>>();

export function fetchVimeoMeta(url = ''): Promise<VimeoMeta | null> {
  const vm = parseVimeo(url);
  if (!vm) return Promise.resolve(null);
  const key = vm.hash ? `${vm.id}/${vm.hash}` : vm.id;
  const existing = vimeoCache.get(key);
  if (existing) return existing;

  const cleanUrl = vm.hash
    ? `https://vimeo.com/${vm.id}/${vm.hash}`
    : `https://vimeo.com/${vm.id}`;

  const req = fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(cleanUrl)}`)
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data) return null;
      const w = Number(data.width) || 0;
      const h = Number(data.height) || 0;
      const rawThumb = String(data.thumbnail_url || '');
      const hdThumb = rawThumb ? rawThumb.replace(/_\d+(?:x\d+)?(\?.*)?$/, '_1280$1') : '';
      return {
        ratio: w > 0 && h > 0 ? w / h : 16 / 9,
        thumb: hdThumb || rawThumb,
        fallbackThumb: rawThumb,
        title: data.title,
        duration: Number(data.duration) || undefined,
      };
    })
    .catch(() => null);

  vimeoCache.set(key, req);
  return req;
}

export function buildVideoEmbedUrl(url = ''): { embedUrl: string; defaultRatio: number } | null {
  const yt = parseYouTube(url);
  if (yt) {
    return {
      embedUrl: `https://www.youtube.com/embed/${yt.id}?autoplay=1&rel=0`,
      defaultRatio: yt.isShorts ? 9 / 16 : 16 / 9,
    };
  }
  const vm = parseVimeo(url);
  if (vm) {
    const params = new URLSearchParams({
      autoplay: '1',
      transparent: '0',
      title: '0',
      byline: '0',
      portrait: '0',
      dnt: '1',
    });
    if (vm.hash) params.set('h', vm.hash);
    return {
      embedUrl: `https://player.vimeo.com/video/${vm.id}?${params.toString()}`,
      defaultRatio: 16 / 9,
    };
  }
  return null;
}

export function getProjectSlides(item: WorkItem): GallerySlide[] {
  if (Array.isArray(item.gallery) && item.gallery.length > 0) {
    return item.gallery.map((s) => ({
      type: s.type || 'image',
      src: s.src || '',
      poster: s.poster || item.poster || '',
      caption: s.caption || '',
    }));
  }
  return [
    {
      type: item.mediaType || 'image',
      src: item.src || '',
      poster: item.poster || '',
      caption: '',
    },
  ];
}

export function getCoverSlide(item: WorkItem): GallerySlide {
  const slides = getProjectSlides(item);
  const idx =
    typeof item.coverIndex === 'number' &&
    item.coverIndex >= 0 &&
    item.coverIndex < slides.length
      ? item.coverIndex
      : 0;
  return slides[idx] || slides[0];
}

export function getImmediateThumb(item: WorkItem): {
  thumbUrl: string;
  vimeoSource?: string;
} {
  const cover = getCoverSlide(item);
  if (cover.type === 'video') {
    if (cover.poster || item.poster) {
      return { thumbUrl: resolveAssetUrl(cover.poster || item.poster) };
    }
    const yt = parseYouTube(cover.src);
    if (yt) {
      return { thumbUrl: `https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg` };
    }
    if (parseVimeo(cover.src)) {
      return { thumbUrl: VIDEO_PLACEHOLDER, vimeoSource: cover.src };
    }
    return { thumbUrl: VIDEO_PLACEHOLDER };
  }
  const raw = cover.src || item.src || '';
  if (isVideoPath(raw)) {
    return { thumbUrl: item.poster ? resolveAssetUrl(item.poster) : VIDEO_PLACEHOLDER };
  }
  return { thumbUrl: resolveAssetUrl(raw) };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function slugifyFilename(raw: string, fallback = 'frame'): string {
  return (
    raw
      .replace(/\.[^.]+$/, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42) || fallback
  );
}

export async function optimizeAndStoreImage(
  file: File,
  folderSlug = 'studio',
  maxEdge = 1800,
  quality = 0.85,
): Promise<{
  assetPath: string;
  previewUrl: string;
  caption: string;
  width: number;
  height: number;
  size: number;
}> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Failed to decode image: ${file.name}`));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('Image encoding failed'));
        },
        'image/webp',
        quality,
      );
    });

    const base = slugifyFilename(file.name, 'photo');
    const stamp = Date.now().toString(36).slice(-5);
    const rand = Math.random().toString(36).slice(2, 5);
    const assetPath = `assets/uploads/${slugifyFilename(folderSlug, 'studio')}/${base}-${stamp}${rand}.webp`;
    const previewUrl = await saveMediaBlob(assetPath, {
      blob,
      name: file.name,
      type: blob.type || 'image/webp',
      size: blob.size,
      width,
      height,
      uploadedAt: Date.now(),
    });

    return {
      assetPath,
      previewUrl,
      caption: file.name.replace(/\.[^.]+$/, ''),
      width,
      height,
      size: blob.size,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function storeVideoAsset(
  file: File,
  folderSlug = 'video',
): Promise<{
  assetPath: string;
  previewUrl: string;
  posterDataUrl: string;
  duration: string;
  size: number;
}> {
  const extMatch = file.name.match(/\.(mov|mp4|webm|m4v|ogv)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'mp4';
  const base = slugifyFilename(file.name, 'film');
  const stamp = Date.now().toString(36).slice(-5);
  const assetPath = `assets/uploads/${slugifyFilename(folderSlug, 'video')}/${base}-${stamp}.${ext}`;

  const previewUrl = await saveMediaBlob(assetPath, {
    blob: file,
    name: file.name,
    type: file.type || (ext === 'mov' ? 'video/quicktime' : `video/${ext}`),
    size: file.size,
    uploadedAt: Date.now(),
  });

  const meta = await extractVideoPosterAndDuration(file);
  let posterPath = '';
  if (meta.posterBlob) {
    posterPath = `assets/uploads/${slugifyFilename(folderSlug, 'video')}/${base}-${stamp}-poster.webp`;
    await saveMediaBlob(posterPath, {
      blob: meta.posterBlob,
      name: `${base}-poster.webp`,
      type: 'image/webp',
      size: meta.posterBlob.size,
      uploadedAt: Date.now(),
    });
  }

  return {
    assetPath,
    previewUrl,
    posterDataUrl: posterPath,
    duration: meta.duration,
    size: file.size,
  };
}

function extractVideoPosterAndDuration(
  file: File,
): Promise<{ posterBlob: Blob | null; duration: string }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const vid = document.createElement('video');
    vid.preload = 'metadata';
    vid.muted = true;
    vid.playsInline = true;
    let done = false;
    const finish = (posterBlob: Blob | null, duration: string) => {
      if (done) return;
      done = true;
      URL.revokeObjectURL(url);
      resolve({ posterBlob, duration });
    };
    const timer = setTimeout(() => finish(null, ''), 5000);
    vid.onerror = () => {
      clearTimeout(timer);
      finish(null, '');
    };
    vid.onloadedmetadata = () => {
      const secs = Math.round(vid.duration || 0);
      const duration =
        secs > 0 ? `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` : '';
      vid.currentTime = Math.min(1, (vid.duration || 0) * 0.15);
      vid.onseeked = () => {
        clearTimeout(timer);
        try {
          const scale = Math.min(1, 1280 / Math.max(vid.videoWidth || 1, vid.videoHeight || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((vid.videoWidth || 640) * scale));
          canvas.height = Math.max(1, Math.round((vid.videoHeight || 360) * scale));
          canvas.getContext('2d')?.drawImage(vid, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((b) => finish(b, duration), 'image/webp', 0.82);
        } catch {
          finish(null, duration);
        }
      };
    };
    vid.src = url;
  });
}
