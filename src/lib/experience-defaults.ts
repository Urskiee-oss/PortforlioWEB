import type { CredentialItem, ExperienceItem, SiteData } from '@/types/site';

export const DEFAULT_EXPERIENCE: ExperienceItem[] = [
  {
    id: 'exp-uri-visuals',
    period: '2024 — Present',
    role: 'Founder, Lead Photographer, Videographer & Editor',
    organization: 'uri.visuals Independent Creative Studio',
    location: 'Philippines · Worldwide',
    type: 'Full Production & Post',
    current: true,
    summary:
      'Directing end-to-end photography, documentary film, and color-graded video productions for live concerts, campus festivals, editorial portraiture, and independent visual features.',
    highlights: [
      'Delivered multi-frame concert galleries & editorial series (UP Cookout | Lapit, Cup of Joe, Street & Editorial).',
      'Single-creator continuity from location lighting & camera operation to narrative edit and DaVinci Resolve grade.',
      'Built redundant dual-card field backup and color-calibrated post-production pipelines.',
    ],
  },
  {
    id: 'exp-live-concert',
    period: '2025 — 2026',
    role: 'Live Music & Event Photographer',
    organization: 'Festival, Concert & Campus Stage Coverage',
    location: 'Metro Manila & Regional Stages',
    type: 'Live Event Stills',
    current: false,
    summary:
      'Capturing high-energy stage performances, crowd atmosphere, and backstage candids under challenging mixed tungsten/LED concert lighting.',
    highlights: [
      'Fast-aperture low-light prime shooting with clean skin-tone recovery across dramatic stage washes.',
      'Same-week press & artist select turnarounds with curated high-resolution web and print masters.',
    ],
  },
  {
    id: 'exp-doc-film',
    period: '2025 — 2026',
    role: 'Documentary Cinematographer & Post-Production Editor',
    organization: 'Field Features & Cultural Storytelling (Undas 2026)',
    location: 'On Location · Philippines',
    type: 'Documentary & News Film',
    current: false,
    summary:
      'Crafting observational field cinematography, natural candlelight/ambient lighting, clean location sound capture, and rhythmic documentary cuts.',
    highlights: [
      'Directed, shot, edited, and graded the Undas 2026 cinematic documentary feature.',
      'Balanced dialogue clarity, atmospheric room tone, and subtle halation film print emulation.',
    ],
  },
];

export const DEFAULT_CREDENTIALS: CredentialItem[] = [
  {
    id: 'cred-resolve',
    title: 'DaVinci Resolve Color Grading & Wide Gamut Finishing',
    issuer: 'Post-Production Color Pipeline',
    year: 'Studio Standard',
    category: 'Color & Post',
    badge: 'Core Mastery',
    proficiency: 95,
    detail:
      'Log-to-Rec.709 color management, shot matching across mixed stage lighting, film print LUT emulation, and skin-tone isolation.',
  },
  {
    id: 'cred-concert-optics',
    title: 'Low-Light Concert & Event Photojournalism',
    issuer: 'Live Stage & Documentary Fieldwork',
    year: 'Field Proven',
    category: 'Photography',
    badge: 'Verified Discipline',
    proficiency: 96,
    detail:
      'High-ISO dynamic range control, fast prime tracking (35mm / 50mm / 85mm), and decisive-moment framing in fast-moving environments.',
  },
  {
    id: 'cred-narrative-edit',
    title: 'Rhythmic Video Editing & Sound Design',
    issuer: 'DaVinci Resolve · Premiere Pro',
    year: 'Post Suite',
    category: 'Editing & Sound',
    badge: 'Core Mastery',
    proficiency: 92,
    detail:
      'Music-driven pacing, J/L-cut narrative flow, dialogue cleanup, atmospheric sound layering, and multi-aspect 16:9 / 9:16 mastering.',
  },
  {
    id: 'cred-lightroom-raw',
    title: 'High-Volume RAW Culling & Editorial Color Calibration',
    issuer: 'Adobe Lightroom Classic Workflow',
    year: 'Color Science',
    category: 'Editorial Stills',
    badge: 'Studio Standard',
    proficiency: 94,
    detail:
      'Consistent tonal roll-off, natural filmic contrast, and cohesive visual identity across 200+ multi-camera event frames.',
  },
  {
    id: 'cred-cinema-motion',
    title: 'Handheld & 3-Axis Gimbal Cinema Operation',
    issuer: '4K Production Rigging',
    year: 'Cinematography',
    category: 'Videography',
    badge: 'Field Proven',
    proficiency: 90,
    detail:
      'Intentional camera movement, 180-degree shutter discipline, portable bi-color LED fill lighting, and on-location audio capture.',
  },
  {
    id: 'cred-data-integrity',
    title: 'Dual-Backup Field Media & Client Proofing Workflow',
    issuer: 'Production Reliability Protocol',
    year: 'Operations',
    category: 'Studio Practice',
    badge: '100% Redundant',
    proficiency: 98,
    detail:
      'Immediate post-shoot checksum offload, organized frame archiving, and interactive contact-sheet client delivery.',
  },
];

export function getResolvedExperience(site?: SiteData | null): ExperienceItem[] {
  if (site && Array.isArray(site.experience) && site.experience.length > 0) {
    return site.experience;
  }
  return DEFAULT_EXPERIENCE;
}

export function getResolvedCredentials(site?: SiteData | null): CredentialItem[] {
  if (site && Array.isArray(site.credentials) && site.credentials.length > 0) {
    return site.credentials;
  }
  return DEFAULT_CREDENTIALS;
}
