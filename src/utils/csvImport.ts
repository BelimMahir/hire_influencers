import {
  CompanyId,
  FIELD_LIMITS,
  InfluencerInput,
  InfluencerStatus,
  PaymentStatus,
} from '../types/influencer';
import { formatPlainAccountOrPhone, normalizeHandle } from './formatters';

export const TEMPLATE_CSV_HEADERS = [
  'Mode of Payment',
  'POST Date',
  'Day Passed',
  'Influencer Name',
  'Instagram Username',
  'Followers',
  'Number',
  'Campaign',
  'Reel Link',
  'Deal Amount (₹)',
  'Payment Status',
  'INVOICE',
  'Bank Name',
  'IFSC code',
  'Account Number',
  'Full Name',
  'Coupon Code',
];

function detectDelimiter(firstLine: string): ',' | '\t' | ';' {
  const tabCount = (firstLine.match(/\t/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const semiCount = (firstLine.match(/;/g) || []).length;
  if (tabCount >= commaCount && tabCount >= semiCount && tabCount > 0) return '\t';
  if (semiCount > commaCount && semiCount > 0) return ';';
  return ',';
}

function parseDelimitedRows(text: string): string[][] {
  const cleanText = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const firstNewline = cleanText.indexOf('\n');
  const firstLine = firstNewline === -1 ? cleanText : cleanText.slice(0, firstNewline);
  const delimiter = detectDelimiter(firstLine);

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i += 1) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c !== '')) {
    rows.push(row);
  }

  return rows;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function sanitizeSafeHttpUrl(raw: string): string {
  let trimmed = raw.trim().slice(0, FIELD_LIMITS.URL_MAX);
  if (!trimmed) return '';
  if (/^(www\.|instagram\.com\/|youtu\.be\/|youtube\.com\/|drive\.google\.com\/)/i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, FIELD_LIMITS.URL_MAX);
    }
  } catch {
    // Ignore invalid URLs
  }
  return '';
}

function extractInstagramHandle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const urlMatch = trimmed.match(/instagram\.com\/([a-zA-Z0-9._]+)/i);
  if (urlMatch && urlMatch[1] && !['reel', 'p', 'stories', 'tv'].includes(urlMatch[1].toLowerCase())) {
    return urlMatch[1];
  }
  return trimmed;
}

function parsePriceValue(raw: string): number {
  const cleaned = raw.replace(/[^\d.]/g, '');
  const val = Number(cleaned);
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(FIELD_LIMITS.PRICE_MAX, Math.round(val)));
}

function parsePaymentStatus(raw: string): PaymentStatus {
  const v = raw.trim().toLowerCase();
  if (v.includes('paid') || v === 'done' || v === 'settled' || v === 'completed') return 'Paid';
  if (v.includes('partial') || v.includes('advance')) return 'Partial';
  return 'Pending';
}

function parseWorkflowStatus(raw: string, reelLink: string): InfluencerStatus {
  const v = raw.trim().toLowerCase();
  if (v === 'completed' || v === 'done') return 'Completed';
  if (v === 'on going' || v === 'ongoing') return 'On Going';
  if (v === 'pending') return 'Pending';
  if (v === 'active') return 'Active';
  return reelLink ? 'Completed' : 'Active';
}

function parseCompanyId(raw: string, fallback: CompanyId): CompanyId {
  const v = raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  if (v === 'aiclapstudio' || v === 'aiclap') return 'ai-clap-studio';
  if (v === 'cfoyantra') return 'cfo-yantra';
  if (v === 'talentpaw') return 'talent-paw';
  return fallback;
}

export function parseInfluencerCsvText(
  rawText: string,
  defaultCompanyId: CompanyId
): { records: InfluencerInput[]; skippedRows: number; scientificNotationCount: number } {
  const rows = parseDelimitedRows(rawText);
  if (rows.length < 2) {
    return { records: [], skippedRows: 0, scientificNotationCount: 0 };
  }

  const headers = rows[0].map(normalizeHeader);
  const colIndex = (aliases: string[]): number => {
    for (const alias of aliases) {
      const idx = headers.indexOf(alias);
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxCompany = colIndex(['company', 'companyid', 'brand']);
  const idxModeOfPayment = colIndex(['modeofpayment', 'paymentmode', 'mode']);
  const idxPostDate = colIndex(['postdate', 'date']);
  const idxDayPassed = colIndex(['daypassed', 'dayspassed']);
  const idxName = colIndex(['influencername', 'influencer', 'name', 'creator', 'creatorname']);
  const idxInstagram = colIndex([
    'instagramusername',
    'instagramid',
    'instagram',
    'instagramhandle',
    'ighandle',
    'igusername',
    'instaid',
    'instagramurl',
    'instagramlink',
    'handle',
    'ig',
  ]);
  const idxFollowers = colIndex(['followers', 'followercount']);
  const idxPhone = colIndex([
    'number',
    'phonenumber',
    'phoneno',
    'phone',
    'mobile',
    'mobilenumber',
    'contact',
    'contactno',
  ]);
  const idxCampaign = colIndex(['campaign', 'campaignname']);
  const idxReelLink = colIndex(['reellink', 'reelpostlink', 'reelurl', 'postlink', 'link', 'url']);
  const idxVideoUrl = colIndex(['videodownloadurl', 'videourl', 'downloadurl', 'videolink']);
  const idxAmount = colIndex([
    'dealamount',
    'dealamountinr',
    'dealamountrs',
    'price',
    'priceinr',
    'amount',
    'amountinr',
    'fee',
    'rate',
    'cost',
    'budget',
  ]);
  const idxPaymentStatus = colIndex(['paymentstatus', 'payment']);
  const idxInvoice = colIndex(['invoice', 'invoiceno', 'invoicenumber']);
  const idxBankName = colIndex(['bankname', 'bank']);
  const idxIfsc = colIndex(['ifsccode', 'ifsc']);
  const idxAccountNumber = colIndex(['accountnumber', 'accountno', 'accnumber']);
  const idxFullName = colIndex(['fullname', 'accountholder', 'beneficiaryname']);
  const idxCouponCode = colIndex(['couponcode', 'coupon', 'promo']);
  const idxAdCode = colIndex([
    'adcode',
    'adscode',
    'partnershipadcode',
    'partnershipcode',
    'sparkcode',
    'boostcode',
    'boostingcode',
  ]);
  const idxCategory = colIndex(['category', 'niche']);
  const idxReelsCount = colIndex(['reelscount', 'reels', 'reel']);
  const idxPostsCount = colIndex(['postscount', 'posts', 'post']);
  const idxStatus = colIndex(['status', 'workflowstatus']);
  const idxNotes = colIndex(['notes', 'remark', 'remarks']);

  const records: InfluencerInput[] = [];
  let skippedRows = 0;
  let scientificNotationCount = 0;
  const scientificRe = /^\s*['"]?\d+(?:\.\d+)?[eE]\+?\d+\s*$/;

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const read = (idx: number) => (idx >= 0 && idx < row.length ? row[idx].trim() : '');

    const name = read(idxName) || read(idxFullName);
    const igRaw = extractInstagramHandle(read(idxInstagram));
    const rawPhoneCell = read(idxPhone);
    if (!name && !igRaw && !rawPhoneCell) {
      skippedRows += 1;
      continue;
    }
    const phoneRaw = formatPlainAccountOrPhone(rawPhoneCell);

    const reelLink = sanitizeSafeHttpUrl(read(idxReelLink));
    const videoDownloadUrl = sanitizeSafeHttpUrl(read(idxVideoUrl));
    const modeOfPayment = read(idxModeOfPayment).slice(0, 60);
    const postDate = read(idxPostDate).slice(0, 40);
    const dayPassed = read(idxDayPassed).slice(0, 40);
    const followers = read(idxFollowers).slice(0, 40);
    const invoice = read(idxInvoice).slice(0, 120);
    const bankName = read(idxBankName).slice(0, 120);
    const ifscCode = read(idxIfsc).slice(0, 40);
    const rawAccountCell = read(idxAccountNumber);
    if (scientificRe.test(rawAccountCell) || scientificRe.test(rawPhoneCell)) {
      scientificNotationCount += 1;
    }
    const accountNumber = formatPlainAccountOrPhone(rawAccountCell).slice(0, 60);
    const fullName = read(idxFullName).slice(0, 120);
    const couponCode = read(idxCouponCode).slice(0, 60);
    const adCode = read(idxAdCode).slice(0, 160);

    const rawReels = read(idxReelsCount);
    const rawPosts = read(idxPostsCount);
    const reelsCount =
      rawReels !== ''
        ? Math.max(0, Math.min(FIELD_LIMITS.COUNT_MAX, Math.round(Number(rawReels)) || 0))
        : 1;
    const postsCount =
      rawPosts !== ''
        ? Math.max(0, Math.min(FIELD_LIMITS.COUNT_MAX, Math.round(Number(rawPosts)) || 0))
        : 0;

    const extraNoteParts: string[] = [];
    if (read(idxNotes)) extraNoteParts.push(read(idxNotes));
    if (followers) extraNoteParts.push(`Followers: ${followers}`);
    if (postDate) extraNoteParts.push(`Post Date: ${postDate}`);
    if (couponCode) extraNoteParts.push(`Coupon: ${couponCode}`);

    const resolvedName = (name || igRaw.replace(/^@+/, '') || phoneRaw || 'Unnamed Creator').slice(
      0,
      FIELD_LIMITS.NAME_MAX
    );

    records.push({
      companyId: idxCompany >= 0 ? parseCompanyId(read(idxCompany), defaultCompanyId) : defaultCompanyId,
      name: resolvedName,
      category: (read(idxCategory) || 'Lifestyle').slice(0, FIELD_LIMITS.CATEGORY_MAX),
      instagramId: normalizeHandle(
        (igRaw || resolvedName || 'creator').slice(0, FIELD_LIMITS.INSTAGRAM_MAX - 1)
      ),
      phone: (phoneRaw || '+91 00000 00000').slice(0, FIELD_LIMITS.PHONE_MAX),
      price: parsePriceValue(read(idxAmount)),
      reelsCount,
      postsCount,
      reelLink,
      videoDownloadUrl,
      status: parseWorkflowStatus(read(idxStatus), reelLink),
      paymentStatus: parsePaymentStatus(read(idxPaymentStatus)),
      campaignName: read(idxCampaign).slice(0, FIELD_LIMITS.CAMPAIGN_NAME_MAX),
      notes: extraNoteParts.join(' · ').slice(0, FIELD_LIMITS.NOTES_MAX),
      modeOfPayment,
      postDate,
      dayPassed,
      followers,
      invoice,
      bankName,
      ifscCode,
      accountNumber,
      fullName,
      couponCode,
      adCode,
    });
  }

  return { records, skippedRows, scientificNotationCount };
}

export function downloadCsvImportTemplate(): void {
  const sampleRow = [
    'UPI / Bank Transfer',
    '2026-12-01',
    '8',
    'Riya Sharma',
    '@riyasharma',
    '125K',
    '+91 98765 43210',
    'Launch Reels Q4',
    'https://www.instagram.com/reel/example',
    '25000',
    'Paid',
    'INV-2026-001',
    'HDFC Bank',
    'HDFC0001234',
    '50100123456789',
    'Riya Sharma',
    'RIYA10',
  ];
  const csv = [TEMPLATE_CSV_HEADERS, sampleRow]
    .map((row) =>
      row
        .map((cell) =>
          cell.includes(',') || cell.includes('"') ? `"${cell.replace(/"/g, '""')}"` : cell
        )
        .join(',')
    )
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'influencer-import-template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
