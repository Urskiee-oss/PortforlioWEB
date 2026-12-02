import React, { useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  Aperture,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Camera,
  Check,
  Clock,
  Copy,
  Film,
  Heart,
  Mail,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import type { ServiceItem, SiteData } from '@/types/site';
import { resolveAssetUrl } from '@/lib/studio-db';
import { CinemaChapter } from './MotionPrimitives';
import { SmartMediaThumb } from './SmartMediaThumb';

interface AboutServicesContactProps {
  site: SiteData;
  selectedProjectType: string;
  onSelectProjectType: (type: string) => void;
  referenceProjects?: Array<{ id: string; title: string }>;
  onRemoveReference?: (id: string) => void;
}

const DELIVERABLE_ADDONS = [
  { id: 'stills', label: 'Graded Stills Gallery', days: 3, express: false },
  { id: '4k-film', label: '4K Highlight / Docu Film', days: 5, express: false },
  { id: 'reels', label: '9:16 Vertical Social Cutdowns', days: 2, express: false },
  { id: 'color', label: 'DaVinci Resolve Custom Grade', days: 2, express: false },
  { id: 'audio', label: 'Location Sound & Mix', days: 1, express: false },
  { id: 'express', label: '48h Express Preview Selects', days: 0, express: true },
];

function renderServiceIcon(service: ServiceItem) {
  const label = `${service.id || ''} ${service.title || ''}`.toLowerCase();
  if (label.includes('photo')) return <Camera className="h-4.5 w-4.5" />;
  if (label.includes('edit') || label.includes('post') || label.includes('grade'))
    return <Sliders className="h-4.5 w-4.5" />;
  if (label.includes('video') || label.includes('film')) return <Film className="h-4.5 w-4.5" />;
  return <Aperture className="h-4.5 w-4.5" />;
}

export const AboutServicesContact: React.FC<AboutServicesContactProps> = ({
  site,
  selectedProjectType,
  onSelectProjectType,
  referenceProjects = [],
  onRemoveReference,
}) => {
  const [emailCopied, setEmailCopied] = useState(false);
  const [inquiryCopied, setInquiryCopied] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [timeline, setTimeline] = useState('');
  const [message, setMessage] = useState('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>(['stills', 'color']);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const turnaroundEstimate = useMemo(() => {
    if (selectedAddons.length === 0) return '3–5 Business Days';
    const picked = DELIVERABLE_ADDONS.filter((a) => selectedAddons.includes(a.id));
    const hasExpress = picked.some((a) => a.express);
    const totalDays = Math.max(2, picked.reduce((acc, a) => acc + a.days, 0));
    const range = `${totalDays}–${totalDays + 3} Business Days`;
    return hasExpress ? `48h Express Selects · ${range} Master` : `${range} Master Delivery`;
  }, [selectedAddons]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
    e.currentTarget.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
  };

  const handleInquireService = (serviceQuery: string) => {
    const options = site.contact?.projectTypes || [];
    const match = options.find((opt) =>
      opt.toLowerCase().includes(serviceQuery.toLowerCase()),
    );
    if (match) onSelectProjectType(match);
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => nameInputRef.current?.focus(), 550);
  };

  const copyEmail = async () => {
    const addr = site.contact?.email || '';
    if (!addr) return;
    try {
      await navigator.clipboard.writeText(addr);
      setEmailCopied(true);
      setTimeout(() => setEmailCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const chosenType =
      selectedProjectType || site.contact?.projectTypes?.[0] || 'Photography';
    const addonLabels = DELIVERABLE_ADDONS.filter((a) =>
      selectedAddons.includes(a.id),
    ).map((a) => a.label);

    const subject = `[${site.shortName || 'uri.visuals'} Inquiry] ${chosenType} — ${name}`;
    const formatted = [
      `Hi ${site.name || 'Uriel'},`,
      '',
      message.trim(),
      '',
      '---',
      `Project Type: ${chosenType}`,
      addonLabels.length ? `Requested Deliverables: ${addonLabels.join(', ')}` : null,
      referenceProjects.length
        ? `Visual Moodboard References: ${referenceProjects.map((r) => r.title).join(', ')}`
        : null,
      `Estimated Turnaround: ${turnaroundEstimate}`,
      timeline.trim() ? `Timeline / Location: ${timeline.trim()}` : null,
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
    ]
      .filter((l) => l !== null)
      .join('\n');

    setSubmittedSummary(formatted);
    window.location.href = `mailto:${site.contact?.email || ''}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(formatted)}`;
  };

  const copyFormattedInquiry = async () => {
    if (!submittedSummary) return;
    try {
      await navigator.clipboard.writeText(submittedSummary);
      setInquiryCopied(true);
      setTimeout(() => setInquiryCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  const brandParts = (site.shortName || 'uri.visuals').split('.');

  return (
    <>
      {/* ============ 03. ABOUT SECTION ============ */}
      <CinemaChapter
        id="about"
        ariaLabel="About the Creator"
        className="px-[var(--pad)] pt-24 pb-16"
        style={{
          background:
            'radial-gradient(65% 45% at 50% 0%, var(--accent-soft) 0%, transparent 65%), var(--bg)',
        }}
      >
        <div className="mx-auto grid w-full max-w-[1400px] items-start gap-12 lg:grid-cols-12 lg:gap-20">
          {/* Left Sticky Framed Photograph */}
          <figure className="m-0 max-w-[460px] lg:sticky lg:top-26 lg:col-span-5 lg:max-w-none">
            <div className="group relative rounded-[22px] border border-[var(--line)] bg-[var(--surface)] p-3 shadow-[var(--shadow-lg)]">
              <div className="aspect-[4/5] overflow-hidden rounded-2xl">
                <SmartMediaThumb
                  src={resolveAssetUrl(site.about?.portrait)}
                  alt={site.about?.portraitCaption || `Work by ${site.name}`}
                  className="grayscale-[12%] transition-all duration-700 group-hover:scale-[1.02] group-hover:grayscale-0"
                />
              </div>
              <span
                aria-hidden="true"
                className="vf-corner vf-corner--tl !top-4 !left-4 !border-[var(--accent)] opacity-80"
              />
              <span
                aria-hidden="true"
                className="vf-corner vf-corner--br !right-4 !bottom-4 !border-[var(--accent)] opacity-80"
              />
              <div className="absolute bottom-6 left-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#0c0c0f]/82 px-3.5 py-1.5 text-xs font-bold text-[#f5f4f0] backdrop-blur-md">
                <span className="pulse-dot" />
                <span className="font-display">
                  {brandParts.map((part, idx) => (
                    <React.Fragment key={idx}>
                      {idx > 0 && <span className="text-[#e8c07d]">.</span>}
                      <span>{part}</span>
                    </React.Fragment>
                  ))}
                </span>
              </div>
            </div>
            <figcaption className="mt-3.5 flex items-center gap-2.5 text-xs text-[var(--muted)]">
              <span className="font-mono-tech rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] text-[var(--accent)]">
                FIG. 01
              </span>
              <span>{site.about?.portraitCaption}</span>
            </figcaption>
          </figure>

          {/* Right Editorial Copy */}
          <div className="lg:col-span-7">
            <p className="font-mono-tech m-0 mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.2em] text-[var(--neutral)] uppercase">
              <span className="text-[var(--accent)]">03</span>
              <span>About the Creator</span>
            </p>
            <h2 className="font-display m-0 mb-6 text-3xl leading-[1.06] font-extrabold tracking-[-0.035em] text-balance sm:text-5xl">
              {site.about?.headline}
            </h2>

            <div className="space-y-4 text-base leading-relaxed text-[var(--neutral)] sm:text-[17px]">
              {(site.about?.bio || []).map((para, idx) => (
                <p key={idx} className="m-0 max-w-[62ch]">
                  {para}
                </p>
              ))}
            </div>

            {site.about?.approach && (
              <div className="relative my-9 overflow-hidden rounded-2xl border border-[var(--line)] border-l-[3px] border-l-[var(--accent)] bg-[var(--surface)] p-7 shadow-[var(--shadow-md)]">
                <span
                  aria-hidden="true"
                  className="font-serif-editorial pointer-events-none absolute -top-3 right-5 text-7xl leading-none text-[var(--accent)] opacity-20 select-none"
                >
                  “
                </span>
                <span className="font-mono-tech mb-2 block text-[10.5px] font-medium tracking-[0.2em] text-[var(--accent)] uppercase">
                  {site.about?.approachTitle || 'Creative Approach'}
                </span>
                <p className="font-serif-editorial relative m-0 text-xl leading-snug text-[var(--text)] sm:text-2xl">
                  {site.about.approach}
                </p>
              </div>
            )}

            <div>
              <h3 className="font-mono-tech m-0 mb-3.5 text-[11px] font-medium tracking-[0.2em] text-[var(--muted)] uppercase">
                Capabilities &amp; Post-Production Toolkit
              </h3>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {(site.about?.skills || []).map((skill, idx) => (
                  <li
                    key={idx}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs text-[var(--neutral)] transition-all hover:-translate-y-0.5 hover:border-[var(--accent-line)] hover:text-[var(--text)]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                    <span>{skill}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </CinemaChapter>

      {/* ============ 04. SERVICES SECTION ============ */}
      <CinemaChapter
        id="services"
        ariaLabel="Creative Services"
        className="px-[var(--pad)] pt-24 pb-16"
      >
        <div className="mx-auto w-full max-w-[1400px]">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono-tech m-0 mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.2em] text-[var(--neutral)] uppercase">
                <span className="text-[var(--accent)]">04</span>
                <span>Services</span>
              </p>
              <h2 className="font-display m-0 text-4xl leading-[1.03] font-extrabold tracking-[-0.038em] sm:text-5xl">
                Creative{' '}
                <span className="font-serif-editorial font-medium text-[var(--accent)]">
                  Capabilities
                </span>
              </h2>
            </div>
            <p className="m-0 max-w-[44ch] text-sm leading-relaxed text-[var(--muted)]">
              Available for standalone commissions or end-to-end visual production from location
              capture to final color-graded master.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {(site.services || []).map((service) => (
              <article
                key={service.id || service.title}
                onPointerMove={handlePointerMove}
                className="spotlight-card group flex flex-col justify-between gap-8 overflow-hidden rounded-[22px] border border-[var(--line)] bg-[var(--surface)] p-7 shadow-[var(--shadow-md)] transition-all duration-500 hover:-translate-y-1 hover:border-[var(--accent-line)] hover:bg-[var(--surface-hover)] hover:shadow-[var(--shadow-lg)] sm:p-8"
              >
                <div className="relative z-10">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <span className="font-mono-tech rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-3 py-1 text-xs font-medium tracking-[0.16em] text-[var(--accent)]">
                      {service.number}
                    </span>
                    <span className="grid h-10 w-10 place-items-center rounded-xl border border-[var(--line)] bg-[var(--bg)] text-[var(--neutral)] transition-colors group-hover:border-[var(--accent-line)] group-hover:text-[var(--accent)]">
                      {renderServiceIcon(service)}
                    </span>
                  </div>

                  <h3 className="font-display m-0 mb-1.5 text-2xl font-bold tracking-tight">
                    {service.title}
                  </h3>
                  <p className="m-0 mb-4 text-xs font-medium text-[var(--neutral)]">
                    {service.subtitle}
                  </p>
                  <p className="m-0 mb-5 text-sm leading-relaxed text-[var(--muted)]">
                    {service.description}
                  </p>

                  <ul className="m-0 grid list-none gap-2.5 border-t border-[var(--line)] pt-4 p-0">
                    {(service.deliverables || []).map((deliv, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 text-[13.5px] text-[var(--neutral)]"
                      >
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                        <span>{deliv}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  data-cursor="SELECT SERVICE"
                  onClick={() => handleInquireService(service.id || service.title)}
                  className="relative z-10 inline-flex w-full items-center justify-between gap-3 rounded-full border border-[var(--line-strong)] bg-[var(--bg)] px-5 py-3.5 text-xs font-semibold tracking-[0.08em] uppercase transition-all hover:border-[var(--text)] hover:bg-[var(--text)] hover:text-[var(--bg)]"
                >
                  <span>{service.cta || `Inquire About ${service.title}`}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </CinemaChapter>

      {/* ============ 05. CONTACT & INTERACTIVE SHOOT CONFIGURATOR ============ */}
      <CinemaChapter
        id="contact"
        ariaLabel="Commission and Contact"
        className="justify-between pt-24"
        innerClassName="flex min-h-[calc(100dvh-6rem)] flex-col justify-between"
        style={{
          background:
            'radial-gradient(65% 45% at 50% 0%, var(--accent-soft) 0%, transparent 65%), var(--bg-charcoal)',
        }}
      >
        <div className="px-[var(--pad)] pb-14">
          <div className="mx-auto grid w-full max-w-[1400px] items-start gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Contact Details */}
          <div className="lg:col-span-5">
            <p className="font-mono-tech m-0 mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.2em] text-[var(--neutral)] uppercase">
              <span className="text-[var(--accent)]">05</span>
              <span>Commission &amp; Contact</span>
            </p>
            <h2 className="font-display m-0 mb-4 text-4xl leading-[1.03] font-extrabold tracking-[-0.038em] text-balance sm:text-5xl">
              {site.contact?.headline || 'Have a story worth telling?'}
            </h2>
            <p className="m-0 mb-8 max-w-[48ch] text-base leading-relaxed text-[var(--neutral)]">
              {site.contact?.invitation}
            </p>

            <div className="grid gap-6 border-t border-[var(--line)] pt-7">
              <div>
                <span className="font-mono-tech mb-2 block text-[10.5px] tracking-[0.18em] text-[var(--muted)] uppercase">
                  Direct Email
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${site.contact?.email || ''}`}
                    className="font-display text-lg font-bold tracking-tight transition-colors hover:text-[var(--accent)] sm:text-xl"
                  >
                    {site.contact?.email}
                  </a>
                  <button
                    type="button"
                    onClick={copyEmail}
                    className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-[10.5px] tracking-[0.06em] text-[var(--neutral)] uppercase transition-colors hover:border-[var(--accent-line)] hover:text-[var(--accent)]"
                  >
                    {emailCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[var(--live)]" />
                        <span className="text-[var(--live)]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {(site.contact?.socials || []).length > 0 && (
                <div>
                  <span className="font-mono-tech mb-2.5 block text-[10.5px] tracking-[0.18em] text-[var(--muted)] uppercase">
                    Social Profiles
                  </span>
                  <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                    {(site.contact?.socials || []).map((soc, idx) => (
                      <li key={idx}>
                        <a
                          href={soc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-xs text-[var(--neutral)] transition-all hover:-translate-y-0.5 hover:border-[var(--accent-line)] hover:text-[var(--text)]"
                        >
                          <span>{soc.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Right Interactive Shoot Configurator + Inquiry Form */}
          <form
            onSubmit={handleSubmit}
            className="grid gap-5 rounded-[22px] border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-lg)] sm:p-8 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] pb-4">
              <span className="font-display text-lg font-bold">
                Shoot &amp; Post-Production Configurator
              </span>
              <span className="font-mono-tech inline-flex items-center gap-2 text-[10.5px] tracking-[0.1em] text-[var(--muted)] uppercase">
                <span className="pulse-dot" />
                <span>Open for bookings</span>
              </span>
            </div>

            {referenceProjects.length > 0 && (
              <div className="space-y-2 rounded-2xl border border-[var(--accent-line)] bg-[var(--accent-soft)] p-3.5">
                <span className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] tracking-[0.15em] text-[var(--accent)] uppercase">
                  <Heart className="h-3 w-3 fill-current" />
                  <span>Attached Moodboard References ({referenceProjects.length})</span>
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {referenceProjects.map((refProj) => (
                    <span
                      key={refProj.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--bg)] px-3 py-1 text-xs text-[var(--text)]"
                    >
                      <span>{refProj.title}</span>
                      {onRemoveReference && (
                        <button
                          type="button"
                          onClick={() => onRemoveReference(refProj.id)}
                          aria-label={`Remove ${refProj.title}`}
                          className="text-[var(--muted)] hover:text-red-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive Deliverables & Live Turnaround Estimator */}
            <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] tracking-[0.15em] text-[var(--accent)] uppercase">
                  <Sparkles className="h-3 w-3" />
                  <span>1. Select Deliverables Scope</span>
                </span>
                <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] text-[var(--accent)]">
                  <Clock className="h-3 w-3" />
                  <span>Est. Turnaround: {turnaroundEstimate}</span>
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {DELIVERABLE_ADDONS.map((addon) => {
                  const active = selectedAddons.includes(addon.id);
                  return (
                    <button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      className={clsx(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-all',
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[#0a0a0b]'
                          : 'border-[var(--line-strong)] bg-[var(--surface)] text-[var(--neutral)] hover:border-[var(--accent-line)]',
                      )}
                    >
                      {active && <Check className="h-3 w-3" />}
                      <span>{addon.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="font-mono-tech text-[10.5px] font-medium tracking-[0.15em] text-[var(--muted)] uppercase">
                  Name
                </span>
                <input
                  ref={nameInputRef}
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name or studio"
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
                />
              </label>

              <label className="grid gap-1.5">
                <span className="font-mono-tech text-[10.5px] font-medium tracking-[0.15em] text-[var(--muted)] uppercase">
                  Email
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="font-mono-tech text-[10.5px] font-medium tracking-[0.15em] text-[var(--muted)] uppercase">
                  Primary Discipline
                </span>
                <select
                  value={selectedProjectType || site.contact?.projectTypes?.[0] || ''}
                  onChange={(e) => onSelectProjectType(e.target.value)}
                  className="w-full cursor-pointer rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {(site.contact?.projectTypes || []).map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5">
                <span className="font-mono-tech text-[10.5px] font-medium tracking-[0.15em] text-[var(--muted)] uppercase">
                  Timeline / Location (Optional)
                </span>
                <input
                  type="text"
                  value={timeline}
                  onChange={(e) => setTimeline(e.target.value)}
                  placeholder="e.g., Dec 2026 · Manila / Remote"
                  className="w-full rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
            </div>

            <label className="grid gap-1.5">
              <span className="font-mono-tech text-[10.5px] font-medium tracking-[0.15em] text-[var(--muted)] uppercase">
                Creative Brief / Details
              </span>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell me about your event, visual mood, deliverables, or post-production scope..."
                className="w-full resize-y rounded-xl border border-[var(--line)] bg-[var(--bg)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)]/70 focus:border-[var(--accent)] focus:outline-none"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <button
                type="submit"
                className="group inline-flex items-center gap-2.5 rounded-full bg-[var(--text)] px-7 py-3.5 text-xs font-semibold tracking-[0.09em] text-[var(--bg)] uppercase shadow-md transition-all hover:-translate-y-0.5 hover:bg-[var(--accent)] hover:text-[#0a0a0b]"
              >
                <Mail className="h-4 w-4" />
                <span>{site.contact?.buttonText || "Let's Work Together"}</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
              <span className="text-xs text-[var(--muted)]">
                Pre-fills selected deliverables &amp; turnaround into your inquiry.
              </span>
            </div>

            {submittedSummary && (
              <div className="rounded-xl border border-[var(--accent-line)] bg-[var(--accent-soft)] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text)]">
                    ✓ Inquiry drafted! No desktop mail app configured? Copy your formatted brief:
                  </span>
                  <button
                    type="button"
                    onClick={copyFormattedInquiry}
                    className="font-mono-tech inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-3 py-1.5 text-[10.5px] font-semibold text-[var(--bg)] uppercase"
                  >
                    {inquiryCopied ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{inquiryCopied ? 'Copied Brief!' : 'Copy Brief'}</span>
                  </button>
                </div>
              </div>
            )}
          </form>
          </div>
        </div>

        {/* ============ FOOTER ============ */}
        <footer className="border-t border-[var(--line)] bg-[var(--bg)] px-[var(--pad)] pt-7 pb-10">
        <div className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center justify-between gap-4 text-xs text-[var(--muted)]">
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-display text-base font-extrabold tracking-tight text-[var(--text)]">
              {brandParts.map((part, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-[var(--accent)]">.</span>}
                  <span>{part}</span>
                </React.Fragment>
              ))}
            </span>
            <span>
              © {new Date().getFullYear()} {site.name || 'Uriel'}. All rights reserved.
            </span>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/admin"
              title="Open Admin Studio (or press Shift+A)"
              className="font-mono-tech inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-1.5 text-[10.5px] tracking-[0.08em] text-[var(--neutral)] uppercase transition-colors hover:border-[var(--accent-line)] hover:text-[var(--accent)]"
            >
              <span>Admin Studio</span>
              <kbd className="rounded border border-[var(--line-strong)] bg-[var(--bg)] px-1.5 py-0.5 text-[9.5px] text-[var(--muted)]">
                ⇧A
              </kbd>
            </a>
            <a
              href="#top"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[var(--neutral)] transition-colors hover:bg-[var(--text)]/7 hover:text-[var(--text)]"
            >
              <span>Back to top</span>
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
        </footer>
      </CinemaChapter>
    </>
  );
};
