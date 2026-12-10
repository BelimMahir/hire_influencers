import { InfluencerRecord, InfluencerInput, FIELD_LIMITS } from '../types/influencer';

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatCompactINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (safe >= 10000000) {
    return `₹${(safe / 10000000).toFixed(2).replace(/\.00$/, '')}Cr`;
  }
  if (safe >= 100000) {
    return `₹${(safe / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  return formatINR(safe);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function normalizeHandle(handle: string): string {
  const cleaned = handle.trim().replace(/^@+/, '');
  const bounded = cleaned.slice(0, FIELD_LIMITS.INSTAGRAM_MAX - 1);
  return bounded ? `@${bounded}` : '@creator';
}

export function getInstagramProfileUrl(handle: string): string {
  const username = handle.trim().replace(/^@+/, '');
  return `https://www.instagram.com/${encodeURIComponent(username)}/`;
}

/**
 * Expands Excel scientific notation (e.g. "9.2201E+15") into plain full digits
 * and strips leading Excel text apostrophes while keeping normal text/phone formatting intact.
 */
export function formatPlainAccountOrPhone(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/^'+/, '');
  if (!trimmed) return '';
  const match = trimmed.match(/^(\d+)(?:\.(\d+))?[eE]\+?(\d+)$/);
  if (!match) return trimmed;

  const intPart = match[1];
  const fracPart = match[2] || '';
  const exp = Number.parseInt(match[3], 10);
  if (!Number.isFinite(exp) || exp < 0 || exp > 30) return trimmed;

  const digits = `${intPart}${fracPart}`;
  const decimalPos = intPart.length + exp;
  if (decimalPos >= digits.length) {
    return `${digits}${'0'.repeat(decimalPos - digits.length)}`;
  }
  return digits.slice(0, decimalPos);
}

function sanitizeQrUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.slice(0, 200000);
  }
  return trimmed.slice(0, FIELD_LIMITS.URL_MAX);
}

export function sanitizeInfluencerInput(raw: InfluencerInput): InfluencerInput {
  const trimCut = (val: string | undefined, max: number) => (val ?? '').trim().slice(0, max);
  const safeInt = (val: number, max: number) =>
    Math.max(0, Math.min(max, Math.round(Number.isFinite(val) ? val : 0)));

  return {
    companyId: raw.companyId,
    name: trimCut(raw.name, FIELD_LIMITS.NAME_MAX) || 'Unnamed Creator',
    category: trimCut(raw.category, FIELD_LIMITS.CATEGORY_MAX) || 'Lifestyle',
    instagramId: normalizeHandle(trimCut(raw.instagramId, FIELD_LIMITS.INSTAGRAM_MAX)),
    phone:
      trimCut(formatPlainAccountOrPhone(raw.phone), FIELD_LIMITS.PHONE_MAX) || '+91 00000 00000',
    price: Math.max(0, Math.min(FIELD_LIMITS.PRICE_MAX, Number(raw.price) || 0)),
    reelsCount: safeInt(raw.reelsCount, FIELD_LIMITS.COUNT_MAX),
    postsCount: safeInt(raw.postsCount, FIELD_LIMITS.COUNT_MAX),
    reelLink: trimCut(raw.reelLink, FIELD_LIMITS.URL_MAX),
    videoDownloadUrl: trimCut(raw.videoDownloadUrl, FIELD_LIMITS.URL_MAX),
    status: raw.status,
    paymentStatus: raw.paymentStatus,
    campaignName: trimCut(raw.campaignName, FIELD_LIMITS.CAMPAIGN_NAME_MAX),
    notes: trimCut(raw.notes, FIELD_LIMITS.NOTES_MAX),
    modeOfPayment: trimCut(raw.modeOfPayment, 60),
    postDate: trimCut(raw.postDate, 40),
    dayPassed: trimCut(raw.dayPassed, 40),
    followers: trimCut(raw.followers, 40),
    invoice: trimCut(raw.invoice, 120),
    bankName: trimCut(raw.bankName, 120),
    ifscCode: trimCut(raw.ifscCode, 40),
    accountNumber: trimCut(formatPlainAccountOrPhone(raw.accountNumber), 60),
    fullName: trimCut(raw.fullName, 120),
    couponCode: trimCut(raw.couponCode, 60),
    qrCodeUrl: sanitizeQrUrl(raw.qrCodeUrl),
    adCode: trimCut(raw.adCode, 160),
  };
}

export function exportInfluencersToCSV(records: InfluencerRecord[], companyLabel: string): void {
  const headers = [
    'Company',
    'Influencer Name',
    'Category',
    'Instagram ID',
    'Followers',
    'Phone Number',
    'Price (INR)',
    'Reels Count',
    'Posts Count',
    'Reel Post Link',
    'Video Download URL',
    'Campaign',
    'Status',
    'Payment Status',
    'Mode of Payment',
    'POST Date',
    'Day Passed',
    'INVOICE',
    'Bank Name',
    'IFSC code',
    'Account Number',
    'Full Name',
    'Coupon Code',
    'Ad Code',
    'Notes',
  ];

  const escapeCell = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = records.map((r) => [
    companyLabel,
    r.name,
    r.category,
    r.instagramId,
    r.followers || '',
    formatPlainAccountOrPhone(r.phone),
    r.price,
    r.reelsCount,
    r.postsCount,
    r.reelLink,
    r.videoDownloadUrl,
    r.campaignName,
    r.status,
    r.paymentStatus,
    r.modeOfPayment || '',
    r.postDate || '',
    r.dayPassed || '',
    r.invoice || '',
    r.bankName || '',
    r.ifscCode || '',
    formatPlainAccountOrPhone(r.accountNumber),
    r.fullName || '',
    r.couponCode || '',
    r.adCode || '',
    r.notes,
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${companyLabel.toLowerCase().replace(/\s+/g, '-')}-influencers-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
