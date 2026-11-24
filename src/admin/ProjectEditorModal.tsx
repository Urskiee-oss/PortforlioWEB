import React, { useState } from 'react';
import clsx from 'clsx';
import {
  ArrowLeft,
  ArrowRight,
  Film,
  Link2,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { BentoSize, GallerySlide, PortfolioCategory, WorkItem } from '@/types/site';
import { resolveAssetUrl } from '@/lib/studio-db';
import {
  isVideoFile,
  optimizeAndStoreImage,
  parseVimeo,
  parseYouTube,
  slugifyFilename,
  storeVideoAsset,
  VIDEO_PLACEHOLDER,
} from '@/lib/media';
import { SmartMediaThumb } from '@/portfolio/components/SmartMediaThumb';

interface ProjectEditorModalProps {
  initialItem: WorkItem | null;
  onClose: () => void;
  onSave: (item: WorkItem) => void;
}

export const ProjectEditorModal: React.FC<ProjectEditorModalProps> = ({
  initialItem,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(initialItem);

  const [title, setTitle] = useState(initialItem?.title || '');
  const [category, setCategory] = useState<PortfolioCategory>(
    initialItem?.category || 'photography',
  );
  const [tag, setTag] = useState(initialItem?.tag || 'Creative Series');
  const [year, setYear] = useState(initialItem?.year || String(new Date().getFullYear()));
  const [location, setLocation] = useState(initialItem?.location || '');
  const [size, setSize] = useState<BentoSize>(initialItem?.size || '');
  const [duration, setDuration] = useState(initialItem?.duration || '');
  const [summary, setSummary] = useState(initialItem?.summary || '');
  const [breakdownText, setBreakdownText] = useState(
    (initialItem?.breakdown || []).join('\n'),
  );
  const [hidden, setHidden] = useState(Boolean(initialItem?.hidden));
  const [coverIndex, setCoverIndex] = useState<number>(initialItem?.coverIndex ?? 0);
  const [gallery, setGallery] = useState<GallerySlide[]>(() =>
    initialItem?.gallery?.length ? [...initialItem.gallery] : [],
  );
  const [beforeSrc, setBeforeSrc] = useState(initialItem?.beforeSrc || '');
  const [afterSrc, setAfterSrc] = useState(initialItem?.afterSrc || '');

  const [externalVideoUrl, setExternalVideoUrl] = useState('');
  const [uploadBusy, setUploadBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const folderSlug = slugifyFilename(
    initialItem?.id || title || 'project',
    'project',
  );

  const handleUploadSlides = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    const list = Array.from(files);
    const added: GallerySlide[] = [];

    try {
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        setUploadBusy(`Optimizing ${i + 1} / ${list.length}: ${f.name}...`);
        if (isVideoFile(f)) {
          const vid = await storeVideoAsset(f, folderSlug);
          if (!duration && vid.duration) setDuration(vid.duration);
          added.push({
            type: 'video',
            src: vid.assetPath,
            poster: vid.posterDataUrl,
            caption: f.name.replace(/\.[^.]+$/, ''),
          });
        } else {
          const img = await optimizeAndStoreImage(f, folderSlug, 1800, 0.85);
          added.push({
            type: 'image',
            src: img.assetPath,
            caption: img.caption,
          });
        }
      }
      setGallery((prev) => [...prev, ...added]);
    } catch (err) {
      setErrorMsg((err as Error)?.message || 'Failed to process uploaded file');
    } finally {
      setUploadBusy(null);
    }
  };

  const handleAddExternalVideo = () => {
    const raw = externalVideoUrl.trim();
    if (!raw) return;
    setGallery((prev) => [
      ...prev,
      {
        type: 'video',
        src: raw,
        poster: '',
        caption: '',
      },
    ]);
    setExternalVideoUrl('');
  };

  const handleBeforeAfterUpload = async (
    which: 'before' | 'after',
    files: FileList | null,
  ) => {
    const f = files?.[0];
    if (!f) return;
    setUploadBusy(`Optimizing ${which} grade image...`);
    try {
      const img = await optimizeAndStoreImage(f, `${folderSlug}-grade`, 1800, 0.86);
      if (which === 'before') setBeforeSrc(img.assetPath);
      else setAfterSrc(img.assetPath);
    } catch (err) {
      setErrorMsg((err as Error)?.message || 'Failed to process grade image');
    } finally {
      setUploadBusy(null);
    }
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= gallery.length) return;
    setGallery((prev) => {
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next;
    });
    if (coverIndex === idx) setCoverIndex(target);
    else if (coverIndex === target) setCoverIndex(idx);
  };

  const removeSlide = (idx: number) => {
    setGallery((prev) => prev.filter((_, i) => i !== idx));
    if (coverIndex >= idx && coverIndex > 0) {
      setCoverIndex((c) => Math.max(0, c - 1));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMsg('Please enter a project title.');
      return;
    }
    if (gallery.length === 0) {
      setErrorMsg('Please upload at least one photo/video or paste a Vimeo/YouTube link.');
      return;
    }
    const safeCover = Math.min(Math.max(0, coverIndex), gallery.length - 1);
    const coverSlide = gallery[safeCover] || gallery[0];
    const generatedId =
      initialItem?.id ||
      `${slugifyFilename(title, 'project')}-${Math.random().toString(36).slice(2, 6)}`;

    const breakdown = breakdownText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    onSave({
      id: generatedId,
      title: title.trim(),
      category,
      tag: tag.trim() || 'Visual Project',
      year: year.trim(),
      location: location.trim(),
      summary: summary.trim(),
      size,
      duration: duration.trim(),
      mediaType: coverSlide.type === 'video' ? 'video' : 'image',
      src: coverSlide.src,
      poster: coverSlide.poster || initialItem?.poster || '',
      coverIndex: safeCover,
      gallery,
      breakdown,
      beforeSrc,
      afterSrc,
      hidden,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[150] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-xl"
    >
      <form
        onSubmit={handleSubmit}
        className="my-auto flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/14 bg-[#121216] text-[#f5f4f0] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <span className="font-mono-tech text-[10px] tracking-[0.18em] text-[#e8c07d] uppercase">
              {isEditing ? 'Edit Project' : 'New Portfolio Project'}
            </span>
            <h2 className="font-display m-0 text-xl font-bold">
              {title || 'Untitled Production'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-[#a1a09a] hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {errorMsg && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
              {errorMsg}
            </div>
          )}

          {uploadBusy && (
            <div className="rounded-xl border border-[#e8c07d]/40 bg-[#e8c07d]/10 px-4 py-3 text-xs font-medium text-[#e8c07d]">
              ⟳ {uploadBusy}
            </div>
          )}

          {/* Primary Metadata */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="grid gap-1.5 sm:col-span-2">
              <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Project Title *
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., UP Cookout | Lapit"
                className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-sm text-white focus:border-[#e8c07d] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5">
              <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Discipline
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PortfolioCategory)}
                className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-sm text-white focus:border-[#e8c07d] focus:outline-none"
              >
                <option value="photography">Photography</option>
                <option value="videography">Videography</option>
                <option value="editing">Video Editing</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <label className="grid gap-1.5">
              <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Genre / Tag
              </span>
              <input
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="Live Concert Series"
                className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-2 text-xs text-white focus:border-[#e8c07d] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5">
              <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Location
              </span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Metro Manila"
                className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-2 text-xs text-white focus:border-[#e8c07d] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5">
              <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Year
              </span>
              <input
                type="text"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2026"
                className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-2 text-xs text-white focus:border-[#e8c07d] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5">
              <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Bento Card Span
              </span>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value as BentoSize)}
                className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3 py-2 text-xs text-white focus:border-[#e8c07d] focus:outline-none"
              >
                <option value="">Standard (4 cols)</option>
                <option value="wide">Wide Landscape (8 cols)</option>
                <option value="tall">Tall Portrait (4 cols × 2 rows)</option>
                <option value="featured">Hero Feature (8 cols × 2 rows)</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Editorial Summary
              </span>
              <textarea
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Short story, lighting notes, or creative context..."
                className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-xs leading-relaxed text-white focus:border-[#e8c07d] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5">
              <span className="font-mono-tech text-[10.5px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Camera, Lens &amp; Crew Specs (1 per line)
              </span>
              <textarea
                rows={3}
                value={breakdownText}
                onChange={(e) => setBreakdownText(e.target.value)}
                placeholder={'Sony ZV-E10 I\nViltrox AF 85mm F1.4 Pro FE\nDaVinci Resolve Grade'}
                className="rounded-xl border border-white/14 bg-[#0a0a0d] px-3.5 py-2.5 text-xs leading-relaxed text-white focus:border-[#e8c07d] focus:outline-none"
              />
            </label>
          </div>

          {/* Media Slides Manager */}
          <div className="space-y-3 rounded-2xl border border-white/12 bg-[#0b0b0e] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono-tech text-[10.5px] tracking-[0.16em] text-[#e8c07d] uppercase">
                  Project Gallery ({gallery.length} file{gallery.length === 1 ? '' : 's'})
                </span>
                <p className="m-0 text-xs text-[#8c8a84]">
                  Photos are auto-optimized to crisp WebP files in{' '}
                  <code className="text-[#d4d1ca]">public/assets/uploads/</code> (zero base64 bloat).
                </p>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#e8c07d] px-4 py-2 text-xs font-semibold text-[#0a0a0b] uppercase transition-opacity hover:opacity-90">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Photos / Videos</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*,.mov"
                  onChange={(e) => {
                    handleUploadSlides(e.target.files);
                    e.currentTarget.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>

            {/* External Vimeo / YouTube Adder */}
            <div className="flex flex-wrap gap-2">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8c8a84]" />
                <input
                  type="url"
                  value={externalVideoUrl}
                  onChange={(e) => setExternalVideoUrl(e.target.value)}
                  placeholder="Or paste Vimeo / YouTube URL (e.g., https://vimeo.com/...)"
                  className="w-full rounded-xl border border-white/12 bg-[#141418] py-2 pr-3 pl-9 text-xs text-white focus:border-[#e8c07d] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleAddExternalVideo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/18 bg-white/8 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Video Link</span>
              </button>
            </div>

            {/* Slide Cards */}
            {gallery.length > 0 && (
              <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3 md:grid-cols-4">
                {gallery.map((slide, idx) => {
                  const isCover = idx === coverIndex;
                  const yt = slide.type === 'video' ? parseYouTube(slide.src) : null;
                  const vm = slide.type === 'video' ? parseVimeo(slide.src) : null;
                  const thumbSrc =
                    slide.type === 'video'
                      ? slide.poster
                        ? resolveAssetUrl(slide.poster)
                        : yt
                          ? `https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg`
                          : VIDEO_PLACEHOLDER
                      : resolveAssetUrl(slide.src);

                  return (
                    <div
                      key={`${slide.src}-${idx}`}
                      className={clsx(
                        'flex flex-col overflow-hidden rounded-xl border bg-[#141418]',
                        isCover ? 'border-[#e8c07d]' : 'border-white/10',
                      )}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                        <SmartMediaThumb
                          src={thumbSrc}
                          vimeoSource={!slide.poster && vm ? slide.src : undefined}
                          alt={slide.caption || `Slide ${idx + 1}`}
                        />
                        {slide.type === 'video' && (
                          <span className="font-mono-tech absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-[9px] text-[#e8c07d] uppercase">
                            <Film className="h-2.5 w-2.5" />
                            Video
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => setCoverIndex(idx)}
                          title="Set as project cover thumbnail"
                          className={clsx(
                            'font-mono-tech absolute top-2 right-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase',
                            isCover
                              ? 'bg-[#e8c07d] text-[#0a0a0b]'
                              : 'bg-black/70 text-white/80 hover:bg-black hover:text-white',
                          )}
                        >
                          <Star className="h-2.5 w-2.5 fill-current" />
                          <span>{isCover ? 'Cover' : 'Set Cover'}</span>
                        </button>
                      </div>

                      <div className="space-y-1.5 p-2">
                        <input
                          type="text"
                          value={slide.caption || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setGallery((prev) =>
                              prev.map((s, i) => (i === idx ? { ...s, caption: val } : s)),
                            );
                          }}
                          placeholder={`Caption #${idx + 1}`}
                          className="w-full rounded border border-white/10 bg-[#0b0b0e] px-2 py-1 text-[11px] text-white focus:border-[#e8c07d] focus:outline-none"
                        />
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveSlide(idx, -1)}
                              className="rounded p-1 text-[#a1a09a] hover:bg-white/10 hover:text-white disabled:opacity-30"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === gallery.length - 1}
                              onClick={() => moveSlide(idx, 1)}
                              className="rounded p-1 text-[#a1a09a] hover:bg-white/10 hover:text-white disabled:opacity-30"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeSlide(idx)}
                            className="rounded p-1 text-red-400 hover:bg-red-500/15"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Optional Before / After Color Grade */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-white/10 bg-[#0b0b0e] p-4 sm:grid-cols-2">
            <div>
              <span className="font-mono-tech mb-1.5 block text-[10px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Optional: Before Grade (Raw / Log Still)
              </span>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-white/16 bg-white/6 px-3 py-1.5 text-xs hover:bg-white/12">
                  Upload Raw
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleBeforeAfterUpload('before', e.target.files)}
                    className="hidden"
                  />
                </label>
                {beforeSrc && (
                  <>
                    <span className="truncate text-[11px] text-[#4ade80]">✓ Set</span>
                    <button
                      type="button"
                      onClick={() => setBeforeSrc('')}
                      className="text-[11px] text-red-400 underline"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>

            <div>
              <span className="font-mono-tech mb-1.5 block text-[10px] tracking-[0.14em] text-[#a1a09a] uppercase">
                Optional: After Grade (Final Color Still)
              </span>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer rounded-lg border border-white/16 bg-white/6 px-3 py-1.5 text-xs hover:bg-white/12">
                  Upload Graded
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleBeforeAfterUpload('after', e.target.files)}
                    className="hidden"
                  />
                </label>
                {afterSrc && (
                  <>
                    <span className="truncate text-[11px] text-[#4ade80]">✓ Set</span>
                    <button
                      type="button"
                      onClick={() => setAfterSrc('')}
                      className="text-[11px] text-red-400 underline"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs text-[#d4d1ca]">
            <input
              type="checkbox"
              checked={hidden}
              onChange={(e) => setHidden(e.target.checked)}
              className="h-4 w-4 accent-[#e8c07d]"
            />
            <span>Save as hidden draft (not shown to public visitors)</span>
          </label>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/10 bg-[#0d0d10] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/16 px-5 py-2 text-xs font-semibold text-[#d4d1ca] uppercase hover:bg-white/8"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={Boolean(uploadBusy)}
            className="rounded-full bg-[#e8c07d] px-6 py-2.5 text-xs font-bold tracking-wider text-[#0a0a0b] uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {isEditing ? 'Save Project Changes' : 'Add Project to Portfolio'}
          </button>
        </div>
      </form>
    </div>
  );
};
