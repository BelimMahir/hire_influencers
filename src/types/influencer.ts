export type CompanyId = 'ai-clap-studio' | 'cfo-yantra' | 'talent-paw';
export type InfluencerStatus = 'Active' | 'On Going' | 'Pending' | 'Completed';
export type PaymentStatus = 'Pending' | 'Partial' | 'Paid';
export type CampaignStatus = 'Active' | 'Draft' | 'Completed';
export type SidebarTab = 'hub' | 'campaigns' | 'payments' | 'reports' | 'settings';

export interface CompanyBrand {
  id: CompanyId;
  name: string;
  tagline: string;
  logoUrl: string;
  logoBg: 'dark' | 'light';
  sidebarLogoClass: string;
  chipLogoClass: string;
  accentHex: string;
  activeButtonClass: string;
  subtleBgClass: string;
  subtleTextClass: string;
  ringClass: string;
  pageBgClass: string;
  bannerClass: string;
  accentBorderClass: string;
  description: string;
}

export const COMPANIES: Record<CompanyId, CompanyBrand> = {
  'ai-clap-studio': {
    id: 'ai-clap-studio',
    name: 'AI Clap Studio',
    tagline: 'Shoot · Create · Elevate',
    logoUrl: '/src/assets/images/ai_clap_studio_white_1796809486717.jpg',
    logoBg: 'light',
    sidebarLogoClass: 'w-full h-full object-contain scale-[1.06]',
    chipLogoClass: 'w-full h-full object-contain p-0.5',
    accentHex: '#4F46E5',
    activeButtonClass: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    subtleBgClass: 'bg-indigo-50 dark:bg-indigo-950/60',
    subtleTextClass: 'text-indigo-700 dark:text-indigo-300',
    ringClass: 'focus:ring-indigo-500/20 focus:border-indigo-500',
    pageBgClass: 'bg-indigo-50/45 dark:bg-[#090B16]',
    bannerClass:
      'bg-gradient-to-r from-indigo-50/90 via-white to-white border-indigo-200/80 dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900 dark:border-indigo-900/60',
    accentBorderClass: 'border-indigo-200/80 dark:border-indigo-900/60',
    description: 'AI video production, creator reels, and digital studio campaigns.',
  },
  'cfo-yantra': {
    id: 'cfo-yantra',
    name: 'CFO Yantra',
    tagline: 'Financial Strategy & Growth',
    logoUrl: '/assets/aistudio/image_9a30b776.png',
    logoBg: 'light',
    sidebarLogoClass: 'w-full h-full object-contain scale-[1.12]',
    chipLogoClass: 'w-full h-full object-contain p-0.5 scale-110',
    accentHex: '#14532D',
    activeButtonClass: 'bg-emerald-800 hover:bg-emerald-900 text-white',
    subtleBgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
    subtleTextClass: 'text-emerald-800 dark:text-emerald-300',
    ringClass: 'focus:ring-emerald-600/20 focus:border-emerald-700',
    pageBgClass: 'bg-emerald-50/45 dark:bg-[#07120D]',
    bannerClass:
      'bg-gradient-to-r from-emerald-50/90 via-white to-white border-emerald-200/80 dark:from-emerald-950/50 dark:via-slate-900 dark:to-slate-900 dark:border-emerald-900/60',
    accentBorderClass: 'border-emerald-200/80 dark:border-emerald-900/60',
    description: 'Finance creators, founder storytelling, and B2B advisory reach.',
  },
  'talent-paw': {
    id: 'talent-paw',
    name: 'Talent Paw',
    tagline: 'Find · Collaborate · Grow',
    logoUrl: '/assets/aistudio/image_ebbbdad8.png',
    logoBg: 'light',
    sidebarLogoClass: 'w-full h-full object-contain scale-[1.18]',
    chipLogoClass: 'w-full h-full object-contain p-0.5 scale-110',
    accentHex: '#6D28D9',
    activeButtonClass: 'bg-violet-700 hover:bg-violet-800 text-white',
    subtleBgClass: 'bg-violet-50 dark:bg-violet-950/60',
    subtleTextClass: 'text-violet-700 dark:text-violet-300',
    ringClass: 'focus:ring-violet-500/20 focus:border-violet-600',
    pageBgClass: 'bg-violet-50/45 dark:bg-[#0E0916]',
    bannerClass:
      'bg-gradient-to-r from-violet-50/90 via-white to-white border-violet-200/80 dark:from-violet-950/50 dark:via-slate-900 dark:to-slate-900 dark:border-violet-900/60',
    accentBorderClass: 'border-violet-200/80 dark:border-violet-900/60',
    description: 'Creator talent scouting, brand collabs, and lifestyle campaigns.',
  },
};

export const COMPANY_ORDER: CompanyId[] = ['ai-clap-studio', 'cfo-yantra', 'talent-paw'];

export const FIELD_LIMITS = {
  NAME_MAX: 100,
  CATEGORY_MAX: 60,
  INSTAGRAM_MAX: 60,
  PHONE_MIN: 5,
  PHONE_MAX: 25,
  PRICE_MAX: 100000000,
  COUNT_MAX: 1000,
  URL_MAX: 500,
  CAMPAIGN_NAME_MAX: 120,
  NOTES_MAX: 500,
  CAMPAIGN_TITLE_MAX: 120,
  BUDGET_MAX: 1000000000,
  TARGET_REELS_MAX: 10000,
  DATE_MAX: 30,
} as const;

export interface InfluencerRecord {
  id: string;
  companyId: CompanyId;
  name: string;
  category: string;
  instagramId: string;
  phone: string;
  price: number;
  reelsCount: number;
  postsCount: number;
  reelLink: string;
  videoDownloadUrl: string;
  status: InfluencerStatus;
  paymentStatus: PaymentStatus;
  campaignName: string;
  notes: string;
  modeOfPayment?: string;
  postDate?: string;
  dayPassed?: string;
  followers?: string;
  invoice?: string;
  bankName?: string;
  ifscCode?: string;
  accountNumber?: string;
  fullName?: string;
  couponCode?: string;
  qrCodeUrl?: string;
  adCode?: string;
  createdAt: number;
  updatedAt: number;
}

export interface InfluencerInput {
  companyId: CompanyId;
  name: string;
  category: string;
  instagramId: string;
  phone: string;
  price: number;
  reelsCount: number;
  postsCount: number;
  reelLink: string;
  videoDownloadUrl: string;
  status: InfluencerStatus;
  paymentStatus: PaymentStatus;
  campaignName: string;
  notes: string;
  modeOfPayment?: string;
  postDate?: string;
  dayPassed?: string;
  followers?: string;
  invoice?: string;
  bankName?: string;
  ifscCode?: string;
  accountNumber?: string;
  fullName?: string;
  couponCode?: string;
  qrCodeUrl?: string;
  adCode?: string;
}

export interface CampaignRecord {
  id: string;
  companyId: CompanyId;
  title: string;
  budget: number;
  targetReels: number;
  status: CampaignStatus;
  startDate: string;
  createdAt: number;
  updatedAt: number;
}

export interface CampaignInput {
  companyId: CompanyId;
  title: string;
  budget: number;
  targetReels: number;
  status: CampaignStatus;
  startDate: string;
}
