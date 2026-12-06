import React from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Printer,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import type { SiteData } from '@/types/site';
import { getResolvedCredentials, getResolvedExperience } from '@/lib/experience-defaults';
import { getProjectSlides } from '@/lib/media';
import { CINEMA_EASE } from './MotionPrimitives';

interface CreatorDossierModalProps {
  open: boolean;
  onClose: () => void;
  site: SiteData;
}

export const CreatorDossierModal: React.FC<CreatorDossierModalProps> = ({
  open,
  onClose,
  site,
}) => {
  if (!open) return null;

  const publishedWork = (site.work || []).filter((w) => !w.hidden);
  const totalFrames = publishedWork.reduce(
    (sum, w) => sum + Math.max(1, getProjectSlides(w).length),
    0,
  );

  const handleDownloadVCard = () => {
    const email = site.contact?.email || 'urielfykeux@gmail.com';
    const vcf = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${site.name || 'Uriel'} (${site.shortName || 'uri.visuals'})`,
      `ORG:${site.shortName || 'uri.visuals'}`,
      `TITLE:${(site.roles || []).join(' / ')}`,
      `EMAIL;TYPE=INTERNET,WORK:${email}`,
      `URL:${window.location.origin}`,
      `NOTE:Photography, Videography & Color Grading Studio (${site.location || 'Available Worldwide'})`,
      'END:VCARD',
    ].join('\r\n');

    const blob = new Blob([vcf], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'uri-visuals-contact.vcf';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Creator Capability Dossier"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[175] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-xl"
    >
      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: CINEMA_EASE }}
        className="my-auto flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] border border-white/16 bg-[#111116] text-[#f5f4f0] shadow-2xl print:max-h-none print:border-0 print:bg-white print:text-black"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0c0c10] px-6 py-4 print:hidden">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <span className="font-mono-tech text-[10.5px] tracking-[0.18em] text-[var(--accent)] uppercase">
              Studio Capability &amp; Credentials Sheet
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadVCard}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/16 bg-white/6 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Save Contact (.vcf)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 py-1.5 text-xs font-bold text-[#0a0a0b] uppercase transition-opacity hover:opacity-90"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dossier"
              className="grid h-8 w-8 place-items-center rounded-full border border-white/15 text-[#8c8a84] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Editorial Dossier Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <h2 className="font-display m-0 text-3xl font-extrabold tracking-tight">
                {site.name || 'Uriel'}{' '}
                <span className="font-serif-editorial font-medium text-[var(--accent)]">
                  ({site.shortName || 'uri.visuals'})
                </span>
              </h2>
              <p className="font-mono-tech m-0 mt-1 text-xs tracking-[0.16em] text-[#a1a09a] uppercase">
                {(site.roles || []).join(' · ')}
              </p>
            </div>

            <div className="space-y-1 text-xs text-[#d4d1ca] sm:text-right">
              <div className="inline-flex items-center gap-1.5 sm:justify-end">
                <Mail className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{site.contact?.email}</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#8c8a84] sm:justify-end">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{site.location || 'Available Worldwide'}</span>
              </div>
            </div>
          </div>

          {/* Key Archive Metrics */}
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-[#0b0b0f] p-4 text-center">
            <div>
              <span className="font-display block text-2xl font-extrabold text-white">
                {publishedWork.length}
              </span>
              <span className="font-mono-tech text-[10px] tracking-[0.14em] text-[#8c8a84] uppercase">
                Published Series
              </span>
            </div>
            <div>
              <span className="font-display block text-2xl font-extrabold text-[var(--accent)]">
                {totalFrames}+
              </span>
              <span className="font-mono-tech text-[10px] tracking-[0.14em] text-[#8c8a84] uppercase">
                Graded Frames
              </span>
            </div>
            <div>
              <span className="font-display block text-2xl font-extrabold text-white">4K</span>
              <span className="font-mono-tech text-[10px] tracking-[0.14em] text-[#8c8a84] uppercase">
                10-Bit Color Pipeline
              </span>
            </div>
          </div>

          {/* Profile Summary */}
          <div className="space-y-2">
            <h3 className="font-mono-tech m-0 text-[10.5px] tracking-[0.18em] text-[var(--accent)] uppercase">
              Creator Profile
            </h3>
            <p className="m-0 text-sm leading-relaxed text-[#d4d1ca]">
              {(site.about?.bio || [])[0]}
            </p>
          </div>

          {/* Experience & Credentials */}
          <div className="space-y-2.5">
            <h3 className="font-mono-tech m-0 text-[10.5px] tracking-[0.18em] text-[var(--accent)] uppercase">
              Experience &amp; Verified Credentials
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {getResolvedExperience(site).map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-xl border border-white/10 bg-[#0b0b0f] p-3.5"
                >
                  <span className="font-mono-tech text-[10px] text-[var(--accent)] uppercase">
                    {exp.period}
                  </span>
                  <p className="font-display m-0 mt-0.5 text-xs font-bold text-white">{exp.role}</p>
                  <p className="m-0 text-[11px] text-[#8c8a84]">{exp.organization}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {getResolvedCredentials(site).map((cred) => (
                <span
                  key={cred.id}
                  className="font-mono-tech rounded-full border border-white/10 bg-[#0b0b0f] px-3 py-1 text-[10px] text-[#d4d1ca]"
                >
                  {cred.title}
                </span>
              ))}
            </div>
          </div>

          {/* Services & Deliverables */}
          <div className="space-y-3">
            <h3 className="font-mono-tech m-0 text-[10.5px] tracking-[0.18em] text-[var(--accent)] uppercase">
              Commission Capabilities &amp; Deliverables
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(site.services || []).map((srv) => (
                <div
                  key={srv.id}
                  className="rounded-xl border border-white/10 bg-[#0b0b0f] p-4"
                >
                  <p className="font-display m-0 text-sm font-bold text-white">{srv.title}</p>
                  <p className="m-0 mt-0.5 mb-2.5 text-[11px] text-[#8c8a84]">{srv.subtitle}</p>
                  <ul className="m-0 space-y-1.5 list-none p-0">
                    {(srv.deliverables || []).slice(0, 3).map((d, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[11px] text-[#d4d1ca]">
                        <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-[var(--accent)]" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Selected Credits */}
          <div className="space-y-2.5">
            <h3 className="font-mono-tech m-0 text-[10.5px] tracking-[0.18em] text-[var(--accent)] uppercase">
              Selected Production Credits
            </h3>
            <div className="divide-y divide-white/8 rounded-xl border border-white/10 bg-[#0b0b0f] px-4">
              {publishedWork.map((w) => (
                <div
                  key={w.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-semibold text-white">{w.title}</span>
                    <span className="ml-2 text-[#8c8a84]">· {w.tag}</span>
                  </div>
                  <span className="font-mono-tech text-[10.5px] text-[var(--accent)] uppercase">
                    {w.category} {w.year ? `· ${w.year}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Post-Production & Camera Toolkit */}
          <div className="space-y-2">
            <h3 className="font-mono-tech m-0 text-[10.5px] tracking-[0.18em] text-[var(--accent)] uppercase">
              Hardware &amp; Post-Production Suite
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(site.about?.skills || []).map((sk, idx) => (
                <span
                  key={idx}
                  className="rounded-full border border-white/12 bg-white/5 px-3 py-1 text-[11px] text-[#d4d1ca]"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Footer CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#0c0c10] px-6 py-4 print:hidden">
          <span className="text-xs text-[#8c8a84]">
            Ready to book a shoot, concert series, or remote edit?
          </span>
          <a
            href="#contact"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--text)] px-5 py-2 text-xs font-bold text-[var(--bg)] uppercase hover:bg-[var(--accent)] hover:text-[#0a0a0b]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Configure Shoot Brief →</span>
          </a>
        </div>
      </motion.div>
    </div>
  );
};
