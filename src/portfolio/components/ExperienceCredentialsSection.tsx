import React, { useMemo, useState } from 'react';
import clsx from 'clsx';
import { motion } from 'motion/react';
import {
  Award,
  Briefcase,
  CheckCircle2,
  FileText,
  MapPin,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { SiteData } from '@/types/site';
import { getResolvedCredentials, getResolvedExperience } from '@/lib/experience-defaults';
import { CINEMA_EASE, Reveal } from './MotionPrimitives';

interface ExperienceCredentialsSectionProps {
  site: SiteData;
  onOpenDossier?: () => void;
}

export const ExperienceCredentialsSection: React.FC<ExperienceCredentialsSectionProps> = ({
  site,
  onOpenDossier,
}) => {
  const experienceList = useMemo(() => getResolvedExperience(site), [site]);
  const credentialList = useMemo(() => getResolvedCredentials(site), [site]);
  const [activeCategory, setActiveCategory] = useState<string>('all');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const c of credentialList) {
      if (c.category?.trim()) set.add(c.category.trim());
    }
    return Array.from(set);
  }, [credentialList]);

  const filteredCredentials = useMemo(() => {
    if (activeCategory === 'all') return credentialList;
    return credentialList.filter((c) => c.category?.trim() === activeCategory);
  }, [credentialList, activeCategory]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mx', `${x.toFixed(1)}px`);
    e.currentTarget.style.setProperty('--my', `${y.toFixed(1)}px`);
  };

  return (
    <section
      id="experience"
      aria-label="Experience and Credentials"
      className="relative border-t border-[var(--line)] px-[var(--pad)] py-20 sm:py-28"
      style={{
        background:
          'radial-gradient(60% 45% at 15% 18%, var(--accent-soft) 0%, transparent 65%), var(--bg)',
      }}
    >
      <div className="mx-auto w-full max-w-[1400px]">
        {/* Section Header */}
        <Reveal className="mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono-tech m-0 mb-3 inline-flex items-center gap-2.5 text-[11px] font-medium tracking-[0.2em] text-[var(--neutral)] uppercase">
              <span className="text-[var(--accent)]">03</span>
              <span>Track Record &amp; Verified Capabilities</span>
            </p>
            <h2 className="font-display m-0 text-4xl leading-[1.03] font-extrabold tracking-[-0.038em] sm:text-5xl">
              Experience &amp;{' '}
              <span className="font-serif-editorial font-medium text-[var(--accent)]">
                Credentials
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="font-mono-tech inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-[11px] text-[var(--neutral)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>
                {experienceList.length} Production Roles · {credentialList.length} Core Credentials
              </span>
            </div>
            {onOpenDossier && (
              <button
                type="button"
                onClick={onOpenDossier}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold tracking-[0.06em] text-[var(--accent)] uppercase transition-all hover:-translate-y-0.5 hover:bg-[var(--accent)] hover:text-[#0a0a0b]"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Printable CV / Dossier</span>
              </button>
            )}
          </div>
        </Reveal>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* LEFT COLUMN: PRODUCTION & CREATIVE EXPERIENCE TIMELINE */}
          <div className="lg:col-span-5">
            <div className="mb-5 flex items-center justify-between gap-3">
              <span className="font-mono-tech inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[var(--accent)] uppercase">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Production &amp; Creative Timeline</span>
              </span>
            </div>

            <div className="relative space-y-5 pl-6 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-[1.5px] before:bg-gradient-to-b before:from-[var(--accent)] before:via-[var(--line-strong)] before:to-transparent">
              {experienceList.map((exp, idx) => (
                <motion.article
                  key={exp.id || idx}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.65, delay: idx * 0.08, ease: CINEMA_EASE }}
                  onPointerMove={handlePointerMove}
                  className="spotlight-card relative rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-md)] transition-all duration-300 hover:border-[var(--accent-line)] sm:p-6"
                >
                  {/* Timeline Node Dot */}
                  <span
                    aria-hidden="true"
                    className={clsx(
                      'absolute top-6 -left-[23px] h-3.5 w-3.5 rounded-full border-2',
                      exp.current
                        ? 'border-[var(--accent)] bg-[var(--accent)] shadow-[0_0_12px_var(--accent)]'
                        : 'border-[var(--accent-line)] bg-[var(--bg)]',
                    )}
                  />

                  <div className="relative z-10">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tech inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.12em] text-[var(--accent)] uppercase">
                        {exp.current && <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
                        <span>{exp.period}</span>
                      </span>
                      {exp.type && (
                        <span className="font-mono-tech text-[10px] tracking-[0.12em] text-[var(--muted)] uppercase">
                          {exp.type}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display m-0 text-lg leading-snug font-bold tracking-tight text-[var(--text)] sm:text-xl">
                      {exp.role}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--neutral)]">
                      <span>{exp.organization}</span>
                      {exp.location && (
                        <span className="inline-flex items-center gap-1 text-[var(--muted)]">
                          <MapPin className="h-3 w-3 text-[var(--accent)]" />
                          <span>{exp.location}</span>
                        </span>
                      )}
                    </div>

                    {exp.summary && (
                      <p className="m-0 mt-3 text-[13px] leading-relaxed text-[var(--muted)]">
                        {exp.summary}
                      </p>
                    )}

                    {(exp.highlights || []).length > 0 && (
                      <ul className="m-0 mt-3.5 grid list-none gap-2 border-t border-[var(--line)] pt-3.5 p-0">
                        {exp.highlights.map((hl, hIdx) => (
                          <li
                            key={hIdx}
                            className="flex items-start gap-2 text-xs leading-relaxed text-[var(--neutral)]"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </motion.article>
              ))}
            </div>
          </div>

          {/* RIGHT COLUMN: VERIFIED CREDENTIALS & TECHNICAL PROFICIENCY */}
          <div className="lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono-tech inline-flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] text-[var(--accent)] uppercase">
                <Award className="h-3.5 w-3.5" />
                <span>Verified Credentials &amp; Technical Proficiency</span>
              </span>

              {categories.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className={clsx(
                      'font-mono-tech rounded-full border px-2.5 py-1 text-[10px] tracking-[0.08em] uppercase transition-all',
                      activeCategory === 'all'
                        ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[#0a0a0b]'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]',
                    )}
                  >
                    All
                  </button>
                  {categories.map((cat) => {
                    const active = activeCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(active ? 'all' : cat)}
                        className={clsx(
                          'font-mono-tech rounded-full border px-2.5 py-1 text-[10px] tracking-[0.08em] uppercase transition-all',
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] font-semibold text-[#0a0a0b]'
                            : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]',
                        )}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {filteredCredentials.map((cred, idx) => {
                const pct =
                  typeof cred.proficiency === 'number'
                    ? Math.max(0, Math.min(100, cred.proficiency))
                    : null;
                return (
                  <motion.article
                    key={cred.id || idx}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-30px' }}
                    transition={{ duration: 0.6, delay: (idx % 4) * 0.06, ease: CINEMA_EASE }}
                    onPointerMove={handlePointerMove}
                    className="spotlight-card group flex flex-col justify-between gap-4 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-md)] transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--accent-line)]"
                  >
                    <div className="relative z-10">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] font-medium tracking-[0.15em] text-[var(--accent)] uppercase">
                          {cred.category}
                        </span>
                        {cred.badge && (
                          <span className="font-mono-tech inline-flex items-center gap-1 rounded-full border border-[var(--line-strong)] bg-[var(--bg)] px-2.5 py-0.5 text-[9.5px] tracking-[0.08em] text-[var(--neutral)] uppercase">
                            <Sparkles className="h-2.5 w-2.5 text-[var(--accent)]" />
                            <span>{cred.badge}</span>
                          </span>
                        )}
                      </div>

                      <h3 className="font-display m-0 text-base leading-snug font-bold tracking-tight text-[var(--text)]">
                        {cred.title}
                      </h3>

                      <p className="font-mono-tech m-0 mt-1 text-[10.5px] text-[var(--muted)]">
                        {cred.issuer}
                        {cred.year ? ` · ${cred.year}` : ''}
                      </p>

                      {cred.detail && (
                        <p className="m-0 mt-3 text-xs leading-relaxed text-[var(--neutral)]/90">
                          {cred.detail}
                        </p>
                      )}
                    </div>

                    {pct !== null && (
                      <div className="relative z-10 border-t border-[var(--line)] pt-3">
                        <div className="font-mono-tech mb-1.5 flex items-center justify-between text-[10px] text-[var(--muted)]">
                          <span className="uppercase tracking-[0.12em]">Proficiency Index</span>
                          <span className="font-semibold text-[var(--accent)]">{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--text)]/8">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${pct}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, delay: 0.15, ease: CINEMA_EASE }}
                            className="h-full rounded-full bg-[var(--accent)]"
                          />
                        </div>
                      </div>
                    )}
                  </motion.article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
