import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const ALLOWED_COMPANIES = new Set(['ai-clap-studio', 'cfo-yantra', 'talent-paw']);
const ALLOWED_STATUSES = new Set(['Active', 'On Going', 'Pending', 'Completed']);
const ALLOWED_PAYMENTS = new Set(['Pending', 'Partial', 'Paid']);
const ALLOWED_CAMPAIGN_STATUSES = new Set(['Active', 'Draft', 'Completed']);

let cachedSupabase: SupabaseClient | null = null;
let cachedSignature = '';

function isValidSupabaseUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '169.254.169.254'
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function getSupabase(): SupabaseClient | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();

  const candidateKeys = [
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.SUPABASE_SECRET_KEY,
    process.env.SUPABASE_SECRET,
    process.env.SECRET_KEY,
    process.env.SUPABASE_KEY,
    process.env.SUPABASE_ANON_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
    process.env.VITE_SUPABASE_ANON_KEY,
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  ]
    .map((v) => (v || '').trim())
    .filter(Boolean);

  const secretPreferred = candidateKeys.find((k) => k.startsWith('sb_secret_'));
  const key = secretPreferred || candidateKeys[0] || '';

  if (!url || !key || !isValidSupabaseUrl(url)) {
    return null;
  }

  const signature = `${url}|${key.slice(0, 12)}`;
  if (!cachedSupabase || cachedSignature !== signature) {
    cachedSupabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedSignature = signature;
  }
  return cachedSupabase;
}

function cleanStr(value: unknown, max: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

function cleanSafeUrl(value: unknown, max = 500): string {
  let str = cleanStr(value, max);
  if (!str) return '';
  if (/^(www\.|instagram\.com\/|youtu\.be\/|youtube\.com\/|drive\.google\.com\/)/i.test(str)) {
    str = `https://${str}`;
  }
  try {
    const parsed = new URL(str);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, max);
    }
  } catch {
    // Allow non-URL strings only if they don't contain dangerous schemes
    if (!/^(javascript|data|vbscript):/i.test(str)) {
      return '';
    }
  }
  return '';
}

function cleanQrValue(value: unknown): string {
  if (typeof value !== 'string') return '';
  const str = value.replace(/\u0000/g, '').trim();
  if (!str) return '';
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(str)) {
    return str.slice(0, 200000);
  }
  return cleanSafeUrl(str, 500);
}

function cleanNumber(value: unknown, min: number, max: number, fallback = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function createId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

interface InfluencerDbRow {
  id: string;
  company_id: string;
  name: string;
  category: string;
  instagram_id: string;
  phone: string;
  price: number;
  reels_count: number;
  posts_count: number;
  reel_link: string;
  video_download_url: string;
  status: string;
  payment_status: string;
  campaign_name: string;
  notes: string;
  mode_of_payment?: string;
  post_date?: string;
  day_passed?: string;
  followers?: string;
  invoice?: string;
  bank_name?: string;
  ifsc_code?: string;
  account_number?: string;
  full_name?: string;
  coupon_code?: string;
  qr_code_url?: string;
  ad_code?: string;
  created_at: number;
  updated_at: number;
}

interface CampaignDbRow {
  id: string;
  company_id: string;
  title: string;
  budget: number;
  target_reels: number;
  status: string;
  start_date: string;
  created_at: number;
  updated_at: number;
}

function toInfluencerApi(row: InfluencerDbRow) {
  return {
    id: row.id,
    companyId: row.company_id,
    name: row.name,
    category: row.category,
    instagramId: row.instagram_id,
    phone: row.phone,
    price: Number(row.price) || 0,
    reelsCount: Number(row.reels_count) || 0,
    postsCount: Number(row.posts_count) || 0,
    reelLink: row.reel_link || '',
    videoDownloadUrl: row.video_download_url || '',
    status: row.status,
    paymentStatus: row.payment_status,
    campaignName: row.campaign_name || '',
    notes: row.notes || '',
    modeOfPayment: row.mode_of_payment || '',
    postDate: row.post_date || '',
    dayPassed: row.day_passed || '',
    followers: row.followers || '',
    invoice: row.invoice || '',
    bankName: row.bank_name || '',
    ifscCode: row.ifsc_code || '',
    accountNumber: row.account_number || '',
    fullName: row.full_name || '',
    couponCode: row.coupon_code || '',
    qrCodeUrl: row.qr_code_url || '',
    adCode: row.ad_code || '',
    createdAt: Number(row.created_at) || Date.now(),
    updatedAt: Number(row.updated_at) || Date.now(),
  };
}

function toCampaignApi(row: CampaignDbRow) {
  return {
    id: row.id,
    companyId: row.company_id,
    title: row.title,
    budget: Number(row.budget) || 0,
    targetReels: Number(row.target_reels) || 0,
    status: row.status,
    startDate: row.start_date || '',
    createdAt: Number(row.created_at) || Date.now(),
    updatedAt: Number(row.updated_at) || Date.now(),
  };
}

function buildInfluencerRow(
  body: Record<string, unknown>,
  id: string,
  createdAt: number,
  updatedAt: number
): InfluencerDbRow | null {
  const companyId = cleanStr(body.companyId, 40);
  if (!ALLOWED_COMPANIES.has(companyId)) return null;

  const rawHandle = cleanStr(body.instagramId, 59).replace(/^@+/, '');
  const instagramId = rawHandle ? `@${rawHandle}` : '@creator';

  const rawStatus = cleanStr(body.status, 30, 'Active');
  const status = ALLOWED_STATUSES.has(rawStatus) ? rawStatus : 'Active';

  const rawPayment = cleanStr(body.paymentStatus, 30, 'Pending');
  const paymentStatus = ALLOWED_PAYMENTS.has(rawPayment) ? rawPayment : 'Pending';

  return {
    id,
    company_id: companyId,
    name: cleanStr(body.name, 100, 'Unnamed Creator') || 'Unnamed Creator',
    category: cleanStr(body.category, 60, 'Lifestyle') || 'Lifestyle',
    instagram_id: instagramId,
    phone: cleanStr(body.phone, 25, '+91 00000 00000') || '+91 00000 00000',
    price: cleanNumber(body.price, 0, 100000000, 0),
    reels_count: Math.round(cleanNumber(body.reelsCount, 0, 1000, 0)),
    posts_count: Math.round(cleanNumber(body.postsCount, 0, 1000, 0)),
    reel_link: cleanSafeUrl(body.reelLink, 500),
    video_download_url: cleanSafeUrl(body.videoDownloadUrl, 500),
    status,
    payment_status: paymentStatus,
    campaign_name: cleanStr(body.campaignName, 120),
    notes: cleanStr(body.notes, 500),
    mode_of_payment: cleanStr(body.modeOfPayment, 60),
    post_date: cleanStr(body.postDate, 40),
    day_passed: cleanStr(body.dayPassed, 40),
    followers: cleanStr(body.followers, 40),
    invoice: cleanStr(body.invoice, 120),
    bank_name: cleanStr(body.bankName, 120),
    ifsc_code: cleanStr(body.ifscCode, 40),
    account_number: cleanStr(body.accountNumber, 60),
    full_name: cleanStr(body.fullName, 120),
    coupon_code: cleanStr(body.couponCode, 60),
    qr_code_url: cleanQrValue(body.qrCodeUrl),
    ad_code: cleanStr(body.adCode, 160),
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

function stripExtendedColumns(row: InfluencerDbRow): InfluencerDbRow {
  return {
    id: row.id,
    company_id: row.company_id,
    name: row.name,
    category: row.category,
    instagram_id: row.instagram_id,
    phone: row.phone,
    price: row.price,
    reels_count: row.reels_count,
    posts_count: row.posts_count,
    reel_link: row.reel_link,
    video_download_url: row.video_download_url,
    status: row.status,
    payment_status: row.payment_status,
    campaign_name: row.campaign_name,
    notes: row.notes,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST204' ||
    error.code === '42703' ||
    (typeof error.message === 'string' && /column .* does not exist|schema cache/i.test(error.message))
  );
}

let loggedPermissionError = false;

async function startServer() {
  const app = express();

  const VIDEO_BUCKET = 'influencer-videos';
  const ALLOWED_VIDEO_MIME = new Set([
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-msvideo',
    'video/x-matroska',
    'video/mpeg',
  ]);

  app.post(
    '/api/videos/upload',
    express.raw({ type: ['video/*', 'application/octet-stream'], limit: '52mb' }),
    async (req: Request, res: Response) => {
      const supabase = getSupabase();
      if (!supabase) {
        return res.status(503).json({ configured: false, error: 'Database not configured' });
      }

      const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : null;
      if (!bodyBuffer || bodyBuffer.length === 0) {
        return res.status(400).json({ error: 'Please select a video file to upload.' });
      }
      if (bodyBuffer.length > 50 * 1024 * 1024) {
        return res.status(413).json({ error: 'Video file must be 50 MB or smaller.' });
      }

      const rawCompany = cleanStr(req.query.companyId, 40, 'ai-clap-studio');
      const companyId = ALLOWED_COMPANIES.has(rawCompany) ? rawCompany : 'ai-clap-studio';
      const rawRecordId = cleanStr(req.query.recordId, 80).replace(/[^a-zA-Z0-9_-]/g, '');
      const rawName = cleanStr(req.query.fileName, 120, 'video.mp4');
      const extMatch = rawName.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
      const ext = extMatch && ['mp4', 'mov', 'webm', 'avi', 'mkv', 'mpeg', 'm4v'].includes(extMatch[1])
        ? extMatch[1]
        : 'mp4';

      const headerType = cleanStr(req.headers['content-type'], 80).split(';')[0].trim().toLowerCase();
      const contentType = ALLOWED_VIDEO_MIME.has(headerType) ? headerType : 'video/mp4';

      const objectPath = `${companyId}/${rawRecordId || createId('vid')}-${Date.now()}.${ext}`;

      try {
        let uploadRes = await supabase.storage
          .from(VIDEO_BUCKET)
          .upload(objectPath, bodyBuffer, { contentType, upsert: true });

        if (uploadRes.error && /bucket.*not found/i.test(uploadRes.error.message || '')) {
          await supabase.storage.createBucket(VIDEO_BUCKET, {
            public: true,
            fileSizeLimit: 52428800,
          });
          uploadRes = await supabase.storage
            .from(VIDEO_BUCKET)
            .upload(objectPath, bodyBuffer, { contentType, upsert: true });
        }

        if (uploadRes.error) {
          console.error('Supabase storage upload error:', uploadRes.error);
          return res.status(500).json({
            error: uploadRes.error.message || 'Unable to upload video to Supabase Storage.',
          });
        }

        const { data: pub } = supabase.storage.from(VIDEO_BUCKET).getPublicUrl(objectPath);
        return res.status(201).json({ url: pub.publicUrl, path: objectPath });
      } catch (err) {
        console.error('Video upload failed:', err);
        return res.status(500).json({ error: 'Unable to upload video to Supabase Storage.' });
      }
    }
  );

  const QR_BUCKET = 'payment-qr-codes';
  const ALLOWED_QR_MIME = new Set([
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/gif',
  ]);

  app.post(
    '/api/qr/upload',
    express.raw({ type: ['image/*', 'application/octet-stream'], limit: '11mb' }),
    async (req: Request, res: Response) => {
      const supabase = getSupabase();
      if (!supabase) {
        return res.status(503).json({ configured: false, error: 'Database not configured' });
      }

      const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : null;
      if (!bodyBuffer || bodyBuffer.length === 0) {
        return res.status(400).json({ error: 'Please select a QR code image to upload.' });
      }
      if (bodyBuffer.length > 10 * 1024 * 1024) {
        return res.status(413).json({ error: 'QR code image must be 10 MB or smaller.' });
      }

      const rawCompany = cleanStr(req.query.companyId, 40, 'ai-clap-studio');
      const companyId = ALLOWED_COMPANIES.has(rawCompany) ? rawCompany : 'ai-clap-studio';
      const rawRecordId = cleanStr(req.query.recordId, 80).replace(/[^a-zA-Z0-9_-]/g, '');
      const rawName = cleanStr(req.query.fileName, 120, 'qr.png');
      const extMatch = rawName.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
      const ext = extMatch && ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(extMatch[1])
        ? extMatch[1]
        : 'png';

      const headerType = cleanStr(req.headers['content-type'], 80).split(';')[0].trim().toLowerCase();
      const contentType = ALLOWED_QR_MIME.has(headerType) ? headerType : 'image/png';
      const objectPath = `${companyId}/${rawRecordId || createId('qr')}-${Date.now()}.${ext}`;

      try {
        let uploadRes = await supabase.storage
          .from(QR_BUCKET)
          .upload(objectPath, bodyBuffer, { contentType, upsert: true });

        if (uploadRes.error && /bucket.*not found/i.test(uploadRes.error.message || '')) {
          await supabase.storage.createBucket(QR_BUCKET, {
            public: true,
            fileSizeLimit: 10485760,
          });
          uploadRes = await supabase.storage
            .from(QR_BUCKET)
            .upload(objectPath, bodyBuffer, { contentType, upsert: true });
        }

        if (uploadRes.error) {
          console.error('Supabase QR upload error:', uploadRes.error);
          return res.status(500).json({
            error: uploadRes.error.message || 'Unable to upload QR code image.',
          });
        }

        const { data: pub } = supabase.storage.from(QR_BUCKET).getPublicUrl(objectPath);
        return res.status(201).json({ url: pub.publicUrl, path: objectPath });
      } catch (err) {
        console.error('QR upload failed:', err);
        return res.status(500).json({ error: 'Unable to upload QR code image.' });
      }
    }
  );

  app.use(express.json({ limit: '10mb' }));
  app.use((err: unknown, _req: Request, res: Response, next: (e?: unknown) => void) => {
    if (err && typeof err === 'object' && 'status' in err) {
      const status = Number((err as { status?: number }).status) || 400;
      return res.status(status).json({ error: 'Invalid or oversized request payload.' });
    }
    return next(err);
  });

  app.get('/api/data', async (_req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    try {
      const [infResult, campResult] = await Promise.all([
        supabase.from('influencers').select('*').order('created_at', { ascending: false }).limit(2000),
        supabase.from('campaigns').select('*').order('created_at', { ascending: false }).limit(500),
      ]);

      const dbError = infResult.error || campResult.error;
      if (dbError) {
        if (dbError.code === '42501') {
          if (!loggedPermissionError) {
            loggedPermissionError = true;
            console.warn('Supabase table permission needed (42501): grant privileges or use sb_secret_ key.');
          }
          return res.status(403).json({
            configured: true,
            permissionDenied: true,
            error: 'Supabase table permission required.',
          });
        }
        console.error('Supabase fetch error:', dbError);
        return res.status(500).json({ error: 'Unable to load records from database.' });
      }

      loggedPermissionError = false;
      return res.json({
        configured: true,
        influencers: (infResult.data || []).map((row) => toInfluencerApi(row as InfluencerDbRow)),
        campaigns: (campResult.data || []).map((row) => toCampaignApi(row as CampaignDbRow)),
      });
    } catch (err) {
      console.error('Database fetch failed:', err);
      return res.status(500).json({ error: 'Unable to load records from database.' });
    }
  });

  app.post('/api/influencers', async (req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const now = Date.now();
    const row = buildInfluencerRow(body, createId('inf'), now, now);
    if (!row) {
      return res.status(400).json({ error: 'Invalid company or influencer input.' });
    }

    try {
      let { data, error } = await supabase.from('influencers').insert(row).select('*').single();
      if (error && isMissingColumnError(error)) {
        const retry = await supabase
          .from('influencers')
          .insert(stripExtendedColumns(row))
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }
      if (error || !data) {
        console.error('Supabase insert influencer error:', error);
        return res.status(500).json({ error: error?.message || 'Unable to save influencer record.' });
      }
      return res.status(201).json(toInfluencerApi(data as InfluencerDbRow));
    } catch (err) {
      console.error('Insert influencer failed:', err);
      return res.status(500).json({ error: 'Unable to save influencer record.' });
    }
  });

  app.post('/api/influencers/import', async (req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const items = Array.isArray(body.records) ? body.records : [];
    if (items.length === 0 || items.length > 2000) {
      return res.status(400).json({ error: 'Provide between 1 and 2000 records to import.' });
    }

    const baseNow = Date.now();
    const rows: InfluencerDbRow[] = [];
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (!item || typeof item !== 'object') continue;
      const row = buildInfluencerRow(
        item as Record<string, unknown>,
        createId('inf'),
        baseNow + (items.length - i),
        baseNow
      );
      if (row) rows.push(row);
    }

    if (rows.length === 0) {
      return res.status(400).json({ error: 'No valid records found in import payload.' });
    }

    try {
      const inserted: ReturnType<typeof toInfluencerApi>[] = [];
      const chunkSize = 200;
      for (let i = 0; i < rows.length; i += chunkSize) {
        const chunk = rows.slice(i, i + chunkSize);
        let { data, error } = await supabase.from('influencers').insert(chunk).select('*');
        if (error && isMissingColumnError(error)) {
          const retry = await supabase
            .from('influencers')
            .insert(chunk.map(stripExtendedColumns))
            .select('*');
          data = retry.data;
          error = retry.error;
        }
        if (error) {
          console.error('Supabase bulk import error:', error);
          return res.status(500).json({
            error:
              error.code === '42501'
                ? 'Supabase table permission required for influencers.'
                : error.message || 'Unable to import influencer records.',
          });
        }
        for (const row of data || []) {
          inserted.push(toInfluencerApi(row as InfluencerDbRow));
        }
      }
      return res.status(201).json({ records: inserted });
    } catch (err) {
      console.error('Bulk import failed:', err);
      return res.status(500).json({ error: 'Unable to import influencer records.' });
    }
  });

  app.patch('/api/influencers/:id', async (req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    const id = cleanStr(req.params.id, 100);
    if (!id) {
      return res.status(400).json({ error: 'Invalid influencer ID.' });
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const updates: Record<string, unknown> = { updated_at: Date.now() };

    if (body.companyId !== undefined) {
      const c = cleanStr(body.companyId, 40);
      if (!ALLOWED_COMPANIES.has(c)) return res.status(400).json({ error: 'Invalid companyId.' });
      updates.company_id = c;
    }
    if (body.name !== undefined) updates.name = cleanStr(body.name, 100, 'Unnamed Creator') || 'Unnamed Creator';
    if (body.category !== undefined) updates.category = cleanStr(body.category, 60, 'Lifestyle') || 'Lifestyle';
    if (body.instagramId !== undefined) {
      const handle = cleanStr(body.instagramId, 59).replace(/^@+/, '');
      updates.instagram_id = handle ? `@${handle}` : '@creator';
    }
    if (body.phone !== undefined) updates.phone = cleanStr(body.phone, 25, '+91 00000 00000');
    if (body.price !== undefined) updates.price = cleanNumber(body.price, 0, 100000000, 0);
    if (body.reelsCount !== undefined) updates.reels_count = Math.round(cleanNumber(body.reelsCount, 0, 1000, 0));
    if (body.postsCount !== undefined) updates.posts_count = Math.round(cleanNumber(body.postsCount, 0, 1000, 0));
    if (body.reelLink !== undefined) updates.reel_link = cleanSafeUrl(body.reelLink, 500);
    if (body.videoDownloadUrl !== undefined) updates.video_download_url = cleanSafeUrl(body.videoDownloadUrl, 500);
    if (body.status !== undefined) {
      const st = cleanStr(body.status, 30);
      if (!ALLOWED_STATUSES.has(st)) return res.status(400).json({ error: 'Invalid status.' });
      updates.status = st;
    }
    if (body.paymentStatus !== undefined) {
      const ps = cleanStr(body.paymentStatus, 30);
      if (!ALLOWED_PAYMENTS.has(ps)) return res.status(400).json({ error: 'Invalid payment status.' });
      updates.payment_status = ps;
    }
    if (body.campaignName !== undefined) updates.campaign_name = cleanStr(body.campaignName, 120);
    if (body.notes !== undefined) updates.notes = cleanStr(body.notes, 500);
    if (body.modeOfPayment !== undefined) updates.mode_of_payment = cleanStr(body.modeOfPayment, 60);
    if (body.postDate !== undefined) updates.post_date = cleanStr(body.postDate, 40);
    if (body.dayPassed !== undefined) updates.day_passed = cleanStr(body.dayPassed, 40);
    if (body.followers !== undefined) updates.followers = cleanStr(body.followers, 40);
    if (body.invoice !== undefined) updates.invoice = cleanStr(body.invoice, 120);
    if (body.bankName !== undefined) updates.bank_name = cleanStr(body.bankName, 120);
    if (body.ifscCode !== undefined) updates.ifsc_code = cleanStr(body.ifscCode, 40);
    if (body.accountNumber !== undefined) updates.account_number = cleanStr(body.accountNumber, 60);
    if (body.fullName !== undefined) updates.full_name = cleanStr(body.fullName, 120);
    if (body.couponCode !== undefined) updates.coupon_code = cleanStr(body.couponCode, 60);
    if (body.qrCodeUrl !== undefined) updates.qr_code_url = cleanQrValue(body.qrCodeUrl);
    if (body.adCode !== undefined) updates.ad_code = cleanStr(body.adCode, 160);

    try {
      let { data, error } = await supabase
        .from('influencers')
        .update(updates)
        .eq('id', id)
        .select('*')
        .single();

      if (error && isMissingColumnError(error)) {
        const coreUpdates: Record<string, unknown> = { ...updates };
        for (const col of [
          'mode_of_payment',
          'post_date',
          'day_passed',
          'followers',
          'invoice',
          'bank_name',
          'ifsc_code',
          'account_number',
          'full_name',
          'coupon_code',
          'qr_code_url',
          'ad_code',
        ]) {
          delete coreUpdates[col];
        }
        const retry = await supabase
          .from('influencers')
          .update(coreUpdates)
          .eq('id', id)
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error || !data) {
        console.error('Supabase update influencer error:', error);
        return res.status(500).json({ error: error?.message || 'Unable to update influencer record.' });
      }
      return res.json(toInfluencerApi(data as InfluencerDbRow));
    } catch (err) {
      console.error('Update influencer failed:', err);
      return res.status(500).json({ error: 'Unable to update influencer record.' });
    }
  });

  app.delete('/api/influencers/:id', async (req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    const id = cleanStr(req.params.id, 100);
    if (!id) return res.status(400).json({ error: 'Invalid influencer ID.' });

    try {
      const { error } = await supabase.from('influencers').delete().eq('id', id);
      if (error) {
        console.error('Supabase delete influencer error:', error);
        return res.status(500).json({ error: 'Unable to delete influencer record.' });
      }
      return res.json({ deleted: true });
    } catch (err) {
      console.error('Delete influencer failed:', err);
      return res.status(500).json({ error: 'Unable to delete influencer record.' });
    }
  });

  app.post('/api/campaigns', async (req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const companyId = cleanStr(body.companyId, 40);
    const title = cleanStr(body.title, 120);
    if (!ALLOWED_COMPANIES.has(companyId) || !title) {
      return res.status(400).json({ error: 'Valid company and campaign title are required.' });
    }

    const rawStatus = cleanStr(body.status, 30, 'Active');
    const status = ALLOWED_CAMPAIGN_STATUSES.has(rawStatus) ? rawStatus : 'Active';
    const now = Date.now();

    const row: CampaignDbRow = {
      id: createId('camp'),
      company_id: companyId,
      title,
      budget: cleanNumber(body.budget, 0, 1000000000, 0),
      target_reels: Math.round(cleanNumber(body.targetReels, 0, 10000, 0)),
      status,
      start_date: cleanStr(body.startDate, 30),
      created_at: now,
      updated_at: now,
    };

    try {
      const { data, error } = await supabase.from('campaigns').insert(row).select('*').single();
      if (error || !data) {
        console.error('Supabase create campaign error:', error);
        return res.status(500).json({ error: 'Unable to create campaign.' });
      }
      return res.status(201).json(toCampaignApi(data as CampaignDbRow));
    } catch (err) {
      console.error('Create campaign failed:', err);
      return res.status(500).json({ error: 'Unable to create campaign.' });
    }
  });

  app.patch('/api/campaigns/:id', async (req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    const id = cleanStr(req.params.id, 100);
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const status = cleanStr(body.status, 30);
    if (!id || !ALLOWED_CAMPAIGN_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid campaign ID or status.' });
    }

    try {
      const { data, error } = await supabase
        .from('campaigns')
        .update({ status, updated_at: Date.now() })
        .eq('id', id)
        .select('*')
        .single();

      if (error || !data) {
        console.error('Supabase update campaign error:', error);
        return res.status(500).json({ error: 'Unable to update campaign.' });
      }
      return res.json(toCampaignApi(data as CampaignDbRow));
    } catch (err) {
      console.error('Update campaign failed:', err);
      return res.status(500).json({ error: 'Unable to update campaign.' });
    }
  });

  app.delete('/api/campaigns/:id', async (req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    const id = cleanStr(req.params.id, 100);
    if (!id) return res.status(400).json({ error: 'Invalid campaign ID.' });

    try {
      const { error } = await supabase.from('campaigns').delete().eq('id', id);
      if (error) {
        console.error('Supabase delete campaign error:', error);
        return res.status(500).json({ error: 'Unable to delete campaign.' });
      }
      return res.json({ deleted: true });
    } catch (err) {
      console.error('Delete campaign failed:', err);
      return res.status(500).json({ error: 'Unable to delete campaign.' });
    }
  });

  app.post('/api/settings/pin/verify', async (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const submittedPin = cleanStr(body.pin, 32);
    if (!submittedPin) {
      return res.status(400).json({ valid: false, error: 'Please enter the edit PIN.' });
    }

    const fallbackPin = cleanStr(process.env.EDIT_PIN || process.env.VITE_EDIT_PIN, 32) || '1234';
    const supabase = getSupabase();
    if (!supabase) {
      return res.json({ valid: submittedPin === fallbackPin });
    }

    try {
      const { data, error } = await supabase
        .from('workspace_settings')
        .select('edit_pin')
        .eq('id', 'default')
        .maybeSingle();

      if (error) {
        // Table not created yet -> fall back cleanly without failing
        return res.json({ valid: submittedPin === fallbackPin });
      }

      const activePin = cleanStr(data?.edit_pin, 32) || fallbackPin;
      return res.json({ valid: submittedPin === activePin });
    } catch {
      return res.json({ valid: submittedPin === fallbackPin });
    }
  });

  app.post('/api/settings/pin', async (req: Request, res: Response) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const currentPin = cleanStr(body.currentPin, 32);
    const newPin = cleanStr(body.newPin, 32);

    if (newPin.length < 4 || newPin.length > 12) {
      return res.status(400).json({ error: 'New PIN must be between 4 and 12 characters.' });
    }

    const fallbackPin = cleanStr(process.env.EDIT_PIN || process.env.VITE_EDIT_PIN, 32) || '1234';
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    try {
      const { data: existing, error: readErr } = await supabase
        .from('workspace_settings')
        .select('edit_pin')
        .eq('id', 'default')
        .maybeSingle();

      if (readErr) {
        return res.status(500).json({
          error: 'Run the latest supabase/schema.sql (workspace_settings table) to sync custom PINs across devices.',
        });
      }

      const activePin = cleanStr(existing?.edit_pin, 32) || fallbackPin;
      if (currentPin !== activePin) {
        return res.status(403).json({ error: 'Current PIN is incorrect.' });
      }

      const { error: upsertErr } = await supabase.from('workspace_settings').upsert({
        id: 'default',
        edit_pin: newPin,
        updated_at: Date.now(),
      });

      if (upsertErr) {
        return res.status(500).json({ error: upsertErr.message || 'Unable to update edit PIN.' });
      }

      return res.json({ updated: true });
    } catch {
      return res.status(500).json({ error: 'Unable to update edit PIN.' });
    }
  });

  app.delete('/api/reset', async (_req: Request, res: Response) => {
    const supabase = getSupabase();
    if (!supabase) {
      return res.status(503).json({ configured: false, error: 'Database not configured' });
    }

    try {
      const [infRes, campRes] = await Promise.all([
        supabase.from('influencers').delete().neq('id', ''),
        supabase.from('campaigns').delete().neq('id', ''),
      ]);
      if (infRes.error || campRes.error) {
        console.error('Supabase reset error:', infRes.error || campRes.error);
        return res.status(500).json({ error: 'Unable to erase database records.' });
      }
      return res.json({ cleared: true });
    } catch (err) {
      console.error('Reset failed:', err);
      return res.status(500).json({ error: 'Unable to erase database records.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        return res.sendFile(indexFile);
      }
      return res.status(404).send('App build not found.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
