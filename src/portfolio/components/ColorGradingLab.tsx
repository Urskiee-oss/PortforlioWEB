import React, { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { MoveHorizontal, Pause, Play, Sliders, Sparkles } from 'lucide-react';
import type { WorkItem } from '@/types/site';
import { resolveAssetUrl } from '@/lib/studio-db';
import { getProjectSlides } from '@/lib/media';

interface ColorGradingLabProps {
  publishedItems: Array<{ item: WorkItem; globalIndex: number }>;
  onInquireGrading: () => void;
}

interface LutPreset {
  id: string;
  name: string;
  badge: string;
  cssFilter: string;
  liftTint: string;
  gammaTint: string;
  gainTint: string;
  notes: string;
  waveform: [number, number, number, number, number, number];
}

const LUT_PRESETS: LutPreset[] = [
  {
    id: 'master',
    name: 'Signature Tungsten Master',
    badge: 'Rec.709 · Master',
    cssFilter: 'contrast(1.04) saturate(1.04)',
    liftTint: '#1a1f2e',
    gammaTint: '#d8b48a',
    gainTint: '#f5dec0',
    notes: 'True skin-tone separation, controlled concert LED highlights, and deep clean blacks.',
    waveform: [38, 62, 78, 70, 84, 54],
  },
  {
    id: 'kodak2383',
    name: 'Kodak 2383 Print Emulation',
    badge: '35mm Print LUT',
    cssFilter: 'contrast(1.13) saturate(1.14) sepia(0.15) hue-rotate(-5deg)',
    liftTint: '#14262b',
    gammaTint: '#e2a96d',
    gainTint: '#ffe4b8',
    notes: 'Classic cinema print S-curve with teal-Split shadows and warm tungsten halation.',
    waveform: [32, 68, 86, 74, 90, 60],
  },
  {
    id: 'bleach',
    name: 'Cobalt Bleach Bypass',
    badge: 'Editorial Grit',
    cssFilter: 'contrast(1.24) saturate(0.64) brightness(0.98) hue-rotate(6deg)',
    liftTint: '#12151f',
    gammaTint: '#8da2ba',
    gainTint: '#dce6f2',
    notes: 'Silver-retained high microcontrast with desaturated midtones and crisp specular roll-off.',
    waveform: [22, 52, 88, 64, 92, 42],
  },
  {
    id: 'ilford',
    name: 'Ilford HP5 Silver Monochrome',
    badge: 'B&W 400 Film',
    cssFilter: 'grayscale(1) contrast(1.26) brightness(1.03)',
    liftTint: '#141414',
    gammaTint: '#8a8a8a',
    gainTint: '#f2f2f2',
    notes: 'Panchromatic monochrome response emphasizing shadow geometry, smoke, and stage beams.',
    waveform: [26, 58, 80, 76, 85, 48],
  },
];

export const ColorGradingLab: React.FC<ColorGradingLabProps> = ({
  publishedItems,
  onInquireGrading,
}) => {
  const plates = useMemo(() => {
    const candidates: Array<{
      id: string;
      title: string;
      subtitle: string;
      src: string;
      beforeSrc?: string;
      exif: string;
    }> = [];

    for (const { item } of publishedItems) {
      if (item.category !== 'photography') continue;
      const slides = getProjectSlides(item).filter((s) => s.type === 'image' && s.src);
      if (!slides.length) continue;
      // Pick landscape-friendly or lead frame
      const chosen =
        item.id.includes('shirebound') && slides[16]
          ? slides[16]
          : item.id.includes('manila') && slides[2]
            ? slides[2]
            : slides[0];
      candidates.push({
        id: item.id,
        title: item.title,
        subtitle: item.tag,
        src: resolveAssetUrl(item.afterSrc || chosen.src),
        beforeSrc: item.beforeSrc ? resolveAssetUrl(item.beforeSrc) : undefined,
        exif:
          item.id.includes('manila')
            ? 'SONY ZV-E10 · 85MM F/1.4 · ISO 125 · 1/1000S · S-LOG3'
            : 'SONY ZV-E10 · 85MM F/1.4 · ISO 1600 · 1/250S · S-LOG3',
      });
    }
    return candidates.slice(0, 4);
  }, [publishedItems]);

  const [plateIdx, setPlateIdx] = useState(0);
  const [lutIdx, setLutIdx] = useState(0);
  const [wipePct, setWipePct] = useState(52);
  const [autoSweep, setAutoSweep] = useState(false);

  useEffect(() => {
    if (!autoSweep) return;
    let frame = 0;
    let t = 0;
    const animate = () => {
      t += 0.022;
      setWipePct(50 + Math.sin(t) * 38);
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [autoSweep]);

  if (plates.length === 0) return null;

  const activePlate = plates[plateIdx % plates.length];
  const activeLut = LUT_PRESETS[lutIdx] || LUT_PRESETS[0];

  return (
    <section
      id="color-lab"
      className="relative border-t border-[var(--line)] px-[var(--pad)] py-20 sm:py-28"
      style={{
        background:
          'radial-gradient(60% 50% at 18% 15%, var(--accent-soft) 0%, transparent 65%), var(--bg-charcoal)',
      }}
    >
      <div className="mx-auto w-full max-w-[1400px]">
        {/* Section Header */}
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono-tech m-0 mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.2em] text-[var(--neutral)] uppercase">
              <span className="text-[var(--accent)]">02</span>
              <span>Interactive Color Science &amp; Post-Production</span>
            </p>
            <h2 className="font-display m-0 text-4xl leading-[1.03] font-extrabold tracking-[-0.038em] sm:text-5xl">
              Color Grading{' '}
              <span className="font-serif-editorial font-medium text-[var(--accent)]">
                Studio Lab
              </span>
            </h2>
          </div>

          {/* Plate Switcher Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {plates.map((pl, idx) => {
              const active = idx === plateIdx % plates.length;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => setPlateIdx(idx)}
                  className={clsx(
                    'rounded-full border px-4 py-2 text-xs font-medium transition-all',
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent)] font-bold text-[#0a0a0b]'
                      : 'border-[var(--line-strong)] bg-[var(--surface)] text-[var(--neutral)] hover:text-[var(--text)]',
                  )}
                >
                  Plate 0{idx + 1} · {pl.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Interactive Grading Console */}
        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left 8-Col Interactive Split Wipe Monitor */}
          <div className="flex flex-col overflow-hidden rounded-[22px] border border-white/14 bg-[#09090c] shadow-2xl lg:col-span-8">
            {/* Top Monitor Telemetry Bar */}
            <div className="font-mono-tech flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0e0e13] px-4 py-2.5 text-[10px] tracking-[0.14em] text-[#a1a09a] uppercase">
              <span className="flex items-center gap-2 text-[#f5f4f0]">
                <span className="h-2 w-2 rounded-full bg-[#ef4444]" />
                <span>SDI OUT · 10-BIT 4:2:2</span>
              </span>
              <span className="truncate text-[#e8c07d]">{activePlate.exif}</span>
              <button
                type="button"
                onClick={() => setAutoSweep((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/16 bg-white/6 px-2.5 py-0.5 text-[10px] text-white hover:border-[#e8c07d] hover:text-[#e8c07d]"
              >
                {autoSweep ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                <span>{autoSweep ? 'Pause Wipe' : 'Auto Sweep'}</span>
              </button>
            </div>

            {/* Split-Wipe Viewport */}
            <div
              data-cursor="DRAG TO COMPARE"
              className="relative aspect-[16/10] w-full overflow-hidden bg-black select-none"
            >
              {/* Right Layer: Final Graded + Active LUT */}
              <img
                src={activePlate.src}
                alt={`${activePlate.title} — ${activeLut.name}`}
                style={{ filter: activeLut.cssFilter }}
                className="h-full w-full object-cover transition-[filter] duration-300"
              />

              {/* Left Layer: Flat S-Log3 Camera Profile (or real raw beforeSrc if uploaded) */}
              <div
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${(100 - wipePct).toFixed(2)}% 0 0)` }}
              >
                <img
                  src={activePlate.beforeSrc || activePlate.src}
                  alt={`${activePlate.title} — Raw Log Profile`}
                  style={{
                    filter: activePlate.beforeSrc
                      ? 'none'
                      : 'contrast(0.68) saturate(0.38) brightness(1.09) sepia(0.08)',
                  }}
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Vertical Wipe Line & Handle */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-10 w-[2px] -translate-x-1/2 bg-[#e8c07d] shadow-[0_0_18px_rgba(232,192,125,0.85)]"
                style={{ left: `${wipePct}%` }}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 z-10 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-[#e8c07d] bg-[#0a0a0d]/90 text-white shadow-2xl backdrop-blur-md"
                style={{ left: `${wipePct}%` }}
              >
                <MoveHorizontal className="h-4 w-4 text-[#e8c07d]" />
              </span>

              {/* Corner Telemetry Labels */}
              <span className="font-mono-tech pointer-events-none absolute bottom-3.5 left-3.5 z-10 rounded-full border border-white/15 bg-black/78 px-3 py-1 text-[10px] tracking-[0.12em] text-[#d4d1ca] uppercase backdrop-blur-md">
                S-Log3 / Flat Sensor
              </span>
              <span className="font-mono-tech pointer-events-none absolute right-3.5 bottom-3.5 z-10 rounded-full border border-[#e8c07d]/50 bg-black/82 px-3 py-1 text-[10px] tracking-[0.12em] text-[#e8c07d] uppercase backdrop-blur-md">
                {activeLut.name}
              </span>

              {/* Interactive Range Scrubber */}
              <input
                type="range"
                min={4}
                max={96}
                step={0.5}
                value={wipePct}
                onChange={(e) => {
                  setAutoSweep(false);
                  setWipePct(Number(e.target.value));
                }}
                aria-label="Drag to compare S-Log3 Raw capture against final color grade"
                className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
              />
            </div>

            {/* Bottom Node Pipeline Strip */}
            <div className="font-mono-tech flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#0c0c10] px-4 py-2.5 text-[10px] text-[#8c8a84]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-white/12 bg-white/5 px-2 py-0.5 text-[#d4d1ca]">
                  01 CST Log→DWG
                </span>
                <span>→</span>
                <span className="rounded border border-white/12 bg-white/5 px-2 py-0.5 text-[#d4d1ca]">
                  02 Primaries
                </span>
                <span>→</span>
                <span className="rounded border border-white/12 bg-white/5 px-2 py-0.5 text-[#d4d1ca]">
                  03 Halation
                </span>
                <span>→</span>
                <span className="rounded border border-[#e8c07d]/45 bg-[#e8c07d]/12 px-2 py-0.5 text-[#e8c07d]">
                  04 {activeLut.badge}
                </span>
              </div>
              <span>Split: {Math.round(wipePct)}%</span>
            </div>
          </div>

          {/* Right 4-Col DaVinci LUT & RGB Scopes Rack */}
          <div className="flex flex-col justify-between gap-5 rounded-[22px] border border-white/14 bg-[#111116] p-6 text-[#f5f4f0] shadow-2xl lg:col-span-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="font-mono-tech inline-flex items-center gap-2 text-[10.5px] tracking-[0.16em] text-[#e8c07d] uppercase">
                  <Sliders className="h-3.5 w-3.5" />
                  <span>Select Film Look / LUT</span>
                </span>
                <span className="font-mono-tech text-[10px] text-[#8c8a84]">DaVinci Resolve</span>
              </div>

              {/* 4 Interactive LUT Buttons */}
              <div className="grid gap-2">
                {LUT_PRESETS.map((lut, idx) => {
                  const active = idx === lutIdx;
                  return (
                    <button
                      key={lut.id}
                      type="button"
                      onClick={() => setLutIdx(idx)}
                      className={clsx(
                        'flex flex-col gap-1 rounded-xl border p-3 text-left transition-all',
                        active
                          ? 'border-[#e8c07d] bg-[#e8c07d]/12'
                          : 'border-white/10 bg-[#0b0b0f] hover:border-white/25',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-xs font-bold text-white">
                          {lut.name}
                        </span>
                        <span
                          className={clsx(
                            'font-mono-tech rounded-full px-2 py-0.5 text-[9.5px] uppercase',
                            active
                              ? 'bg-[#e8c07d] font-semibold text-[#0a0a0b]'
                              : 'bg-white/8 text-[#a1a09a]',
                          )}
                        >
                          {lut.badge}
                        </span>
                      </div>
                      <p className="m-0 text-[11px] leading-snug text-[#a1a09a]">{lut.notes}</p>
                    </button>
                  );
                })}
              </div>

              {/* Simulated Lift / Gamma / Gain Wheels + RGB Parade Scope */}
              <div className="rounded-xl border border-white/10 bg-[#0a0a0e] p-3.5">
                <div className="font-mono-tech mb-2.5 flex items-center justify-between text-[9.5px] tracking-[0.16em] text-[#8c8a84] uppercase">
                  <span>RGB Parade &amp; Color Wheels</span>
                  <span className="text-[#4ade80]">IRE 0–100</span>
                </div>

                <div className="grid grid-cols-3 gap-2 border-b border-white/8 pb-3 text-center">
                  {[
                    { label: 'LIFT', color: activeLut.liftTint },
                    { label: 'GAMMA', color: activeLut.gammaTint },
                    { label: 'GAIN', color: activeLut.gainTint },
                  ].map((w) => (
                    <div key={w.label} className="flex flex-col items-center gap-1">
                      <span className="relative grid h-10 w-10 place-items-center rounded-full border border-white/16 bg-[#131318]">
                        <span
                          style={{ background: w.color }}
                          className="h-4 w-4 rounded-full border border-white/30 transition-colors duration-300"
                        />
                      </span>
                      <span className="font-mono-tech text-[9px] text-[#8c8a84]">{w.label}</span>
                    </div>
                  ))}
                </div>

                {/* Live Animated RGB Histogram Bars */}
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    { ch: 'R', barCls: 'bg-red-400/75', mult: 1.04 },
                    { ch: 'G', barCls: 'bg-emerald-400/75', mult: 0.92 },
                    { ch: 'B', barCls: 'bg-sky-400/75', mult: lutIdx === 2 ? 1.1 : 0.84 },
                  ].map((channel) => (
                    <div
                      key={channel.ch}
                      className="flex h-12 items-end gap-1 rounded-lg bg-black/60 p-1.5"
                    >
                      {activeLut.waveform.map((val, idx) => (
                        <span
                          key={idx}
                          style={{ height: `${Math.min(100, Math.round(val * channel.mult))}%` }}
                          className={clsx(
                            'flex-1 rounded-t-xs transition-all duration-500',
                            channel.barCls,
                          )}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onInquireGrading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#e8c07d] px-5 py-3 text-xs font-bold tracking-[0.09em] text-[#0a0a0b] uppercase transition-opacity hover:opacity-90"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Book Editing &amp; Color Grading</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
