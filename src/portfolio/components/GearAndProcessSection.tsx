import React, { useState } from 'react';
import clsx from 'clsx';
import { AnimatePresence, motion } from 'motion/react';
import {
  Aperture,
  Camera,
  CheckCircle2,
  Cpu,
  Film,
  Headphones,
  Layers,
  Sparkles,
} from 'lucide-react';
import { resolveAssetUrl } from '@/lib/studio-db';
import { CinemaChapter, CINEMA_EASE, Reveal } from './MotionPrimitives';

interface GearAndProcessSectionProps {
  sampleImageSrc?: string;
}

const GEAR_TABS = [
  {
    id: 'optics',
    label: 'Camera & Prime Glass',
    icon: Camera,
    items: [
      {
        name: 'Sony ZV-E10 (E-Mount)',
        role: 'Primary APS-C Hybrid Body',
        spec: '24.2MP Exmor CMOS · S-Log3 / HLG · Real-Time Eye AF',
      },
      {
        name: 'Viltrox AF 85mm F1.4 Pro FE',
        role: 'Signature Concert & Portrait Prime',
        spec: '127.5mm equiv. · Creamy bokeh · Low-light stage isolation',
      },
      {
        name: 'Wide & Standard Street Glass',
        role: 'Environmental & Documentary Framing',
        spec: 'Fast aperture primes for architecture & candid street stories',
      },
      {
        name: 'ND & Diffusion Filtration',
        role: '180° Shutter Rule & Highlight Halation',
        spec: 'Variable ND + subtle mist diffusion for organic practical bloom',
      },
    ],
  },
  {
    id: 'capture',
    label: 'Location & Audio Rig',
    icon: Headphones,
    items: [
      {
        name: 'Directional & Wireless Location Audio',
        role: 'Clean Dialogue & Stage Ambience',
        spec: 'Dual-channel capture with wind protection & safety track (-12dB)',
      },
      {
        name: '3-Axis Gimbal & Handheld Cage Rig',
        role: 'Controlled Cinema Motion',
        spec: 'Balanced tracking shots + organic handheld documentary texture',
      },
      {
        name: 'Portable Bi-Color LED Fill',
        role: 'Key & Rim Accent Lighting',
        spec: 'High-CRI 2700K–6500K tungsten/daylight matching on location',
      },
      {
        name: 'Dual-Backup Field Workflow',
        role: 'Redundant Card Offload',
        spec: 'Immediate checksum verification after every concert or shoot day',
      },
    ],
  },
  {
    id: 'post',
    label: 'Color & Post Suite',
    icon: Cpu,
    items: [
      {
        name: 'DaVinci Resolve Studio Pipeline',
        role: 'Color Grading & Finishing',
        spec: 'DaVinci Wide Gamut · Custom 2383 Film Print & Halation Node Tree',
      },
      {
        name: 'Adobe Lightroom Classic',
        role: 'Batch RAW Culling & Tonal Calibration',
        spec: 'Consistent skin-tone & color science across 200+ event selects',
      },
      {
        name: 'Premiere Pro & Sound Design',
        role: 'Rhythmic Narrative Cutting',
        spec: 'J/L-cut dialogue pacing, foley layering & LUFS broadcast loudness',
      },
      {
        name: 'Multi-Aspect Master Delivery',
        role: 'Cinema + Social Formats',
        spec: '16:9 4K Master · 4:5 Editorial Stills · 9:16 Reels Cutdowns',
      },
    ],
  },
] as const;

const APERTURE_STOPS = [
  { f: 1.4, blurPx: 12, shutter: '1/2000s', iso: 'ISO 400', label: 'Wide Open · Dreamy Subject Isolation' },
  { f: 2.0, blurPx: 8, shutter: '1/1000s', iso: 'ISO 400', label: 'Crisp Portrait Separation' },
  { f: 2.8, blurPx: 5, shutter: '1/500s', iso: 'ISO 800', label: 'Balanced Stage & Context' },
  { f: 5.6, blurPx: 2, shutter: '1/250s', iso: 'ISO 1600', label: 'Environmental Street Context' },
  { f: 11, blurPx: 0, shutter: '1/125s', iso: 'ISO 3200', label: 'Deep Focus Architecture' },
];

const WORKFLOW_STEPS = [
  {
    num: '01',
    title: 'Brief, Moodboard & Location Plan',
    time: 'Pre-Production',
    desc: 'Aligning on visual references, lighting conditions, shot list, and deliverable aspect ratios before stepping on set.',
  },
  {
    num: '02',
    title: 'Principal Photography & Cinema Capture',
    time: 'On Location',
    desc: 'Calm direction, intentional framing with fast f/1.4 glass, and clean dual-system location audio capture.',
  },
  {
    num: '03',
    title: 'Culling, Narrative Cut & Sound Mix',
    time: 'Post-Production',
    desc: 'Selecting peak emotional frames and shaping footage around musical rhythm, natural pacing, and clean audio.',
  },
  {
    num: '04',
    title: 'Color Grading & Multi-Format Delivery',
    time: 'Final Master',
    desc: 'Custom film-inspired color grading in DaVinci Resolve & Lightroom, delivered via high-speed gallery & 4K masters.',
  },
];

export const GearAndProcessSection: React.FC<GearAndProcessSectionProps> = ({
  sampleImageSrc = 'assets/uploads/up-cookout-lapit-q61z/01-dsc03998.webp',
}) => {
  const [activeTab, setActiveTab] = useState<(typeof GEAR_TABS)[number]['id']>('optics');
  const [stopIdx, setStopIdx] = useState<number>(0);

  const currentTab = GEAR_TABS.find((t) => t.id === activeTab) || GEAR_TABS[0];
  const stop = APERTURE_STOPS[stopIdx] || APERTURE_STOPS[0];
  const imgUrl = resolveAssetUrl(sampleImageSrc);
  const irisRadius = Math.max(8, Math.round(34 - stopIdx * 5.8));

  return (
    <>
      <CinemaChapter
        id="gear"
        ariaLabel="Inside the Kit Bag"
        className="px-[var(--pad)] pt-24 pb-16"
        style={{
          background:
            'radial-gradient(55% 45% at 85% 15%, var(--accent-soft) 0%, transparent 65%), var(--bg-charcoal)',
        }}
      >
        <div className="mx-auto w-full max-w-[1400px]">
          {/* PART 1: GEAR LOCKER + INTERACTIVE 85MM F/1.4 APERTURE SIMULATOR */}
          <div>
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono-tech m-0 mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.2em] text-[var(--neutral)] uppercase">
                <span className="text-[var(--accent)]">02</span>
                <span>Optics, Rig &amp; Finishing Pipeline</span>
              </p>
              <h2 className="font-display m-0 text-4xl leading-[1.03] font-extrabold tracking-[-0.038em] sm:text-5xl">
                Inside the{' '}
                <span className="font-serif-editorial font-medium text-[var(--accent)]">
                  Kit Bag
                </span>
              </h2>
            </div>

            {/* Animated Pill Switcher */}
            <div className="inline-flex flex-wrap gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1 shadow-[var(--shadow-md)]">
              {GEAR_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={clsx(
                      'relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors',
                      active ? 'text-[#0a0a0b] font-semibold' : 'text-[var(--muted)] hover:text-[var(--text)]',
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="gearActivePill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[var(--accent)]"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left 7-Col Animated Equipment Cards */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentTab.id}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: CINEMA_EASE }}
                  className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                >
                  {currentTab.items.map((gear) => (
                    <div
                      key={gear.name}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-md)] transition-colors hover:border-[var(--accent-line)]"
                    >
                      <div>
                        <span className="font-mono-tech text-[10px] tracking-[0.15em] text-[var(--accent)] uppercase">
                          {gear.role}
                        </span>
                        <h3 className="font-display m-0 mt-1 text-base font-bold text-[var(--text)]">
                          {gear.name}
                        </h3>
                      </div>
                      <p className="font-mono-tech m-0 border-t border-[var(--line)] pt-2.5 text-[11px] leading-relaxed text-[var(--muted)]">
                        {gear.spec}
                      </p>
                    </div>
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right 5-Col Interactive 85mm f/1.4 Optical Bokeh Simulator */}
            <Reveal delay={0.12} className="lg:col-span-5">
              <div className="flex h-full flex-col justify-between gap-4 overflow-hidden rounded-[22px] border border-white/14 bg-[#0b0b0f] p-5 text-[#f5f4f0] shadow-2xl">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] tracking-[0.16em] text-[#e8c07d] uppercase">
                      <Aperture className="h-3.5 w-3.5" />
                      <span>Interactive Lens Simulator</span>
                    </span>
                    <h3 className="font-display m-0 mt-0.5 text-base font-bold text-white">
                      85mm Prime · f/{stop.f.toFixed(1)} Depth of Field
                    </h3>
                  </div>

                  {/* Animated Iris SVG */}
                  <svg className="h-12 w-12 shrink-0" viewBox="0 0 100 100" fill="none">
                    <circle cx="50" cy="50" r="44" stroke="rgba(255,255,255,0.22)" strokeWidth="3" />
                    <circle
                      cx="50"
                      cy="50"
                      r={irisRadius}
                      fill="rgba(232,192,125,0.18)"
                      stroke="#e8c07d"
                      strokeWidth="3"
                      style={{ transition: 'r 0.3s cubic-bezier(0.22,1,0.36,1)' }}
                    />
                  </svg>
                </div>

                {/* Simulated Subject vs Background Bokeh Frame */}
                <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-white/12 bg-black">
                  {/* Blurred background layer */}
                  <img
                    src={imgUrl}
                    alt=""
                    aria-hidden="true"
                    style={{
                      filter: `blur(${stop.blurPx}px) brightness(0.88)`,
                      transform: 'scale(1.08)',
                      transition: 'filter 0.3s ease-out',
                    }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                  {/* Sharp center subject mask */}
                  <img
                    src={imgUrl}
                    alt="85mm depth of field preview"
                    style={{
                      maskImage:
                        'radial-gradient(ellipse 36% 68% at 48% 52%, black 55%, transparent 92%)',
                      WebkitMaskImage:
                        'radial-gradient(ellipse 36% 68% at 48% 52%, black 55%, transparent 92%)',
                    }}
                    className="relative z-10 h-full w-full object-cover"
                  />
                  <div className="font-mono-tech absolute inset-x-3 bottom-2.5 z-20 flex items-center justify-between rounded-lg bg-black/75 px-3 py-1 text-[10px] text-[#e8c07d] backdrop-blur-md">
                    <span>85MM · F/{stop.f.toFixed(1)}</span>
                    <span className="text-white/80">
                      {stop.shutter} · {stop.iso}
                    </span>
                  </div>
                </div>

                {/* F-Stop Click Stops */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-1.5">
                    {APERTURE_STOPS.map((st, idx) => {
                      const active = idx === stopIdx;
                      return (
                        <button
                          key={st.f}
                          type="button"
                          onClick={() => setStopIdx(idx)}
                          className={clsx(
                            'font-mono-tech flex-1 rounded-lg border py-1.5 text-[11px] transition-all',
                            active
                              ? 'border-[#e8c07d] bg-[#e8c07d] font-bold text-[#0a0a0b]'
                              : 'border-white/12 bg-white/5 text-[#a1a09a] hover:text-white',
                          )}
                        >
                          f/{st.f}
                        </button>
                      );
                    })}
                  </div>
                  <p className="font-mono-tech m-0 text-center text-[10.5px] text-[#a1a09a]">
                    {stop.label}
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
          </div>
        </div>
      </CinemaChapter>

      {/* PART 2: 4-STAGE PRODUCTION WORKFLOW TIMELINE */}
      <CinemaChapter
        id="process"
        ariaLabel="Production Workflow"
        className="bg-[var(--bg)] px-[var(--pad)] pt-24 pb-16"
      >
        <div className="mx-auto w-full max-w-[1400px]">
          <Reveal className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="font-mono-tech mb-2 block text-[11px] tracking-[0.2em] text-[var(--accent)] uppercase">
                From First Brief to Final Master
              </span>
              <h3 className="font-display m-0 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Production{' '}
                <span className="font-serif-editorial font-medium text-[var(--accent)]">
                  Workflow
                </span>
              </h3>
            </div>
            <span className="font-mono-tech text-xs text-[var(--muted)]">
              Single-creator continuity across capture, edit &amp; grade
            </span>
          </Reveal>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((step, idx) => (
              <Reveal key={step.num} delay={idx * 0.08}>
                <div className="group relative flex h-full flex-col justify-between gap-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-md)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent-line)]">
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="font-mono-tech rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
                        {step.num}
                      </span>
                      <span className="font-mono-tech text-[10px] tracking-[0.14em] text-[var(--muted)] uppercase">
                        {step.time}
                      </span>
                    </div>
                    <h4 className="font-display m-0 mb-2 text-lg font-bold leading-snug text-[var(--text)]">
                      {step.title}
                    </h4>
                    <p className="m-0 text-xs leading-relaxed text-[var(--muted)]">{step.desc}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--accent)] opacity-80">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span className="font-mono-tech text-[10px] uppercase">Quality Verified</span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </CinemaChapter>
    </>
  );
};
