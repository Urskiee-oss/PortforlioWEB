export type PortfolioCategory = 'photography' | 'videography' | 'editing';

export type BentoSize = '' | 'wide' | 'tall' | 'featured';

export type HeroBgMode = 'reel' | 'video' | 'image' | 'solid';

export interface GallerySlide {
  type: 'image' | 'video';
  src: string;
  poster?: string;
  caption?: string;
}

export interface WorkItem {
  id: string;
  category: PortfolioCategory;
  tag: string;
  title: string;
  summary: string;
  year?: string;
  location?: string;
  mediaType: 'image' | 'video';
  src: string;
  poster?: string;
  duration?: string;
  size?: BentoSize;
  coverIndex?: number;
  gallery: GallerySlide[];
  breakdown: string[];
  beforeSrc?: string;
  afterSrc?: string;
  hidden?: boolean;
}

export interface IntroAnimationConfig {
  enabled: boolean;
  word: string;
  tagline: string;
}

export interface HeroConfig {
  headline: string;
  subheadline: string;
  bioSentence: string;
  primaryCta: string;
  secondaryCta: string;
  bgMode?: HeroBgMode;
  reelImages?: string[];
  video?: string;
  poster?: string;
  bgImage?: string;
  overlayOpacity?: number;
  grayscale?: number;
}

export interface AboutConfig {
  portrait: string;
  portraitCaption: string;
  headline: string;
  bio: string[];
  approachTitle: string;
  approach: string;
  skills: string[];
}

export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  deliverables: string[];
  cta: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface ContactConfig {
  headline: string;
  invitation: string;
  buttonText: string;
  email: string;
  projectTypes: string[];
  socials: SocialLink[];
}

export interface ThemeConfig {
  bg: string;
  bgCharcoal: string;
  text: string;
  neutral: string;
  accent?: string;
}

export interface MotionStudioConfig {
  enableScrollRail?: boolean;
  enableManifesto?: boolean;
  manifestoQuote?: string;
  filmGrain?: 'off' | 'subtle' | 'heavy';
  enableCustomCursor?: boolean;
}

export interface ExperienceItem {
  id: string;
  period: string;
  role: string;
  organization: string;
  location?: string;
  type?: string;
  summary: string;
  highlights: string[];
  current?: boolean;
}

export interface CredentialItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
  category: string;
  badge?: string;
  proficiency?: number;
  detail?: string;
}

export interface SiteData {
  tabTitle: string;
  name: string;
  shortName: string;
  roles: string[];
  location: string;
  introAnimation: IntroAnimationConfig;
  hero: HeroConfig;
  work: WorkItem[];
  about: AboutConfig;
  experience?: ExperienceItem[];
  credentials?: CredentialItem[];
  services: ServiceItem[];
  contact: ContactConfig;
  theme: ThemeConfig;
  motionConfig?: MotionStudioConfig;
  _publishedAt?: number;
}

export interface ActivityEntry {
  id: string;
  text: string;
  at: number;
  timeLabel?: string;
}

export interface StoredMediaBlob {
  blob: Blob;
  name: string;
  type: string;
  size: number;
  width?: number;
  height?: number;
  uploadedAt: number;
}
