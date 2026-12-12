import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  CampaignInput,
  CampaignRecord,
  CampaignStatus,
  FIELD_LIMITS,
  InfluencerInput,
  InfluencerRecord,
  InfluencerStatus,
  PaymentStatus,
} from '../types/influencer';
import { sanitizeInfluencerInput } from '../utils/formatters';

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

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

function readBrowserSupabaseEnv(): { url: string; key: string } {
  const url = (import.meta.env.VITE_SUPABASE_URL || '').trim();
  const key = (
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    import.meta.env.VITE_SUPABASE_KEY ||
    ''
  ).trim();
  return { url, key };
}

export function getBrowserSupabaseDiagnostics(): {
  hasUrl: boolean;
  hasKey: boolean;
  invalidUrl: boolean;
} {
  const { url, key } = readBrowserSupabaseEnv();
  const hasUrl = Boolean(url);
  const hasKey = Boolean(key);
  let invalidUrl = false;
  if (hasUrl) {
    try {
      const parsed = new URL(url);
      invalidUrl = parsed.protocol !== 'https:' && parsed.protocol !== 'http:';
    } catch {
      invalidUrl = true;
    }
  }
  return { hasUrl, hasKey, invalidUrl };
}

export function getBrowserSupabase(): SupabaseClient | null {
  const { url, key } = readBrowserSupabaseEnv();
  if (!url || !key) return null;
  const { invalidUrl } = getBrowserSupabaseDiagnostics();
  if (invalidUrl) return null;

  const sig = `${url}|${key.slice(0, 12)}`;
  if (!cachedClient || cachedKey !== sig) {
    cachedClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedKey = sig;
  }
  return cachedClient;
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST204' ||
    error.code === '42703' ||
    (typeof error.message === 'string' && /column .* does not exist|schema cache/i.test(error.message))
  );
}

function toInfluencerRecord(row: InfluencerDbRow): InfluencerRecord {
  return {
    id: row.id,
    companyId: row.company_id as InfluencerRecord['companyId'],
    name: row.name,
    category: row.category,
    instagramId: row.instagram_id,
    phone: row.phone,
    price: Number(row.price) || 0,
    reelsCount: Number(row.reels_count) || 0,
    postsCount: Number(row.posts_count) || 0,
    reelLink: row.reel_link || '',
    videoDownloadUrl: row.video_download_url || '',
    status: row.status as InfluencerStatus,
    paymentStatus: row.payment_status as PaymentStatus,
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

function toCampaignRecord(row: CampaignDbRow): CampaignRecord {
  return {
    id: row.id,
    companyId: row.company_id as CampaignRecord['companyId'],
    title: row.title,
    budget: Number(row.budget) || 0,
    targetReels: Number(row.target_reels) || 0,
    status: row.status as CampaignStatus,
    startDate: row.start_date || '',
    createdAt: Number(row.created_at) || Date.now(),
    updatedAt: Number(row.updated_at) || Date.now(),
  };
}

function buildRow(input: InfluencerInput, id: string, createdAt: number, updatedAt: number): InfluencerDbRow {
  const clean = sanitizeInfluencerInput(input);
  return {
    id,
    company_id: clean.companyId,
    name: clean.name,
    category: clean.category,
    instagram_id: clean.instagramId,
    phone: clean.phone,
    price: clean.price,
    reels_count: clean.reelsCount,
    posts_count: clean.postsCount,
    reel_link: clean.reelLink,
    video_download_url: clean.videoDownloadUrl,
    status: clean.status,
    payment_status: clean.paymentStatus,
    campaign_name: clean.campaignName,
    notes: clean.notes,
    mode_of_payment: clean.modeOfPayment || '',
    post_date: clean.postDate || '',
    day_passed: clean.dayPassed || '',
    followers: clean.followers || '',
    invoice: clean.invoice || '',
    bank_name: clean.bankName || '',
    ifsc_code: clean.ifscCode || '',
    account_number: clean.accountNumber || '',
    full_name: clean.fullName || '',
    coupon_code: clean.couponCode || '',
    qr_code_url: clean.qrCodeUrl || '',
    ad_code: clean.adCode || '',
    created_at: createdAt,
    updated_at: updatedAt,
  };
}

function stripExtended(row: InfluencerDbRow): InfluencerDbRow {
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

export async function fetchBrowserSupabaseData(client: SupabaseClient): Promise<{
  influencers: InfluencerRecord[];
  campaigns: CampaignRecord[];
}> {
  const [infRes, campRes] = await Promise.all([
    client.from('influencers').select('*').order('created_at', { ascending: false }).limit(2000),
    client.from('campaigns').select('*').order('created_at', { ascending: false }).limit(500),
  ]);
  const err = infRes.error || campRes.error;
  if (err) throw new Error(err.message);
  return {
    influencers: (infRes.data || []).map((r) => toInfluencerRecord(r as InfluencerDbRow)),
    campaigns: (campRes.data || []).map((r) => toCampaignRecord(r as CampaignDbRow)),
  };
}

export async function createInfluencerBrowserSupabase(
  client: SupabaseClient,
  input: InfluencerInput
): Promise<InfluencerRecord> {
  const now = Date.now();
  const row = buildRow(input, createId('inf'), now, now);
  let { data, error } = await client.from('influencers').insert(row).select('*').single();
  if (error && isMissingColumnError(error)) {
    const retry = await client.from('influencers').insert(stripExtended(row)).select('*').single();
    data = retry.data;
    error = retry.error;
  }
  if (error || !data) throw new Error(error?.message || 'Unable to save influencer record.');
  return toInfluencerRecord(data as InfluencerDbRow);
}

export async function bulkImportBrowserSupabase(
  client: SupabaseClient,
  inputs: InfluencerInput[]
): Promise<InfluencerRecord[]> {
  const baseNow = Date.now();
  const rows = inputs.map((item, idx) =>
    buildRow(item, createId('inf'), baseNow + (inputs.length - idx), baseNow)
  );
  const inserted: InfluencerRecord[] = [];
  const chunkSize = 150;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    let { data, error } = await client.from('influencers').insert(chunk).select('*');
    if (error && isMissingColumnError(error)) {
      const retry = await client
        .from('influencers')
        .insert(chunk.map(stripExtended))
        .select('*');
      data = retry.data;
      error = retry.error;
    }
    if (error) {
      throw new Error(
        error.code === '42501'
          ? 'Supabase table permission required for influencers.'
          : error.message || 'Unable to import influencer records.'
      );
    }
    for (const r of data || []) {
      inserted.push(toInfluencerRecord(r as InfluencerDbRow));
    }
  }
  return inserted;
}

export async function updateInfluencerBrowserSupabase(
  client: SupabaseClient,
  id: string,
  patch: Partial<InfluencerInput>
): Promise<InfluencerRecord> {
  const updates: Record<string, unknown> = { updated_at: Date.now() };
  if (patch.companyId !== undefined) updates.company_id = patch.companyId;
  if (patch.name !== undefined) updates.name = patch.name;
  if (patch.category !== undefined) updates.category = patch.category;
  if (patch.instagramId !== undefined) updates.instagram_id = patch.instagramId;
  if (patch.phone !== undefined) updates.phone = patch.phone;
  if (patch.price !== undefined) updates.price = patch.price;
  if (patch.reelsCount !== undefined) updates.reels_count = patch.reelsCount;
  if (patch.postsCount !== undefined) updates.posts_count = patch.postsCount;
  if (patch.reelLink !== undefined) updates.reel_link = patch.reelLink;
  if (patch.videoDownloadUrl !== undefined) updates.video_download_url = patch.videoDownloadUrl;
  if (patch.status !== undefined) updates.status = patch.status;
  if (patch.paymentStatus !== undefined) updates.payment_status = patch.paymentStatus;
  if (patch.campaignName !== undefined) updates.campaign_name = patch.campaignName;
  if (patch.notes !== undefined) updates.notes = patch.notes;
  if (patch.modeOfPayment !== undefined) updates.mode_of_payment = patch.modeOfPayment;
  if (patch.postDate !== undefined) updates.post_date = patch.postDate;
  if (patch.dayPassed !== undefined) updates.day_passed = patch.dayPassed;
  if (patch.followers !== undefined) updates.followers = patch.followers;
  if (patch.invoice !== undefined) updates.invoice = patch.invoice;
  if (patch.bankName !== undefined) updates.bank_name = patch.bankName;
  if (patch.ifscCode !== undefined) updates.ifsc_code = patch.ifscCode;
  if (patch.accountNumber !== undefined) updates.account_number = patch.accountNumber;
  if (patch.fullName !== undefined) updates.full_name = patch.fullName;
  if (patch.couponCode !== undefined) updates.coupon_code = patch.couponCode;
  if (patch.qrCodeUrl !== undefined) updates.qr_code_url = patch.qrCodeUrl;
  if (patch.adCode !== undefined) updates.ad_code = patch.adCode;

  let { data, error } = await client
    .from('influencers')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();
  if (error && isMissingColumnError(error)) {
    const core = { ...updates };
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
      delete core[col];
    }
    const retry = await client.from('influencers').update(core).eq('id', id).select('*').single();
    data = retry.data;
    error = retry.error;
  }
  if (error || !data) throw new Error(error?.message || 'Unable to update influencer record.');
  return toInfluencerRecord(data as InfluencerDbRow);
}

export async function deleteInfluencerBrowserSupabase(
  client: SupabaseClient,
  id: string
): Promise<void> {
  const { error } = await client.from('influencers').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function createCampaignBrowserSupabase(
  client: SupabaseClient,
  input: CampaignInput
): Promise<CampaignRecord> {
  const now = Date.now();
  const row: CampaignDbRow = {
    id: createId('camp'),
    company_id: input.companyId,
    title: input.title.trim().slice(0, FIELD_LIMITS.CAMPAIGN_TITLE_MAX),
    budget: Math.max(0, Math.min(FIELD_LIMITS.BUDGET_MAX, Number(input.budget) || 0)),
    target_reels: Math.max(
      0,
      Math.min(FIELD_LIMITS.TARGET_REELS_MAX, Math.round(input.targetReels) || 0)
    ),
    status: input.status,
    start_date: input.startDate.slice(0, FIELD_LIMITS.DATE_MAX),
    created_at: now,
    updated_at: now,
  };
  const { data, error } = await client.from('campaigns').insert(row).select('*').single();
  if (error || !data) throw new Error(error?.message || 'Unable to create campaign.');
  return toCampaignRecord(data as CampaignDbRow);
}

export async function updateCampaignStatusBrowserSupabase(
  client: SupabaseClient,
  id: string,
  status: CampaignStatus
): Promise<CampaignRecord> {
  const { data, error } = await client
    .from('campaigns')
    .update({ status, updated_at: Date.now() })
    .eq('id', id)
    .select('*')
    .single();
  if (error || !data) throw new Error(error?.message || 'Unable to update campaign.');
  return toCampaignRecord(data as CampaignDbRow);
}

export async function deleteCampaignBrowserSupabase(
  client: SupabaseClient,
  id: string
): Promise<void> {
  const { error } = await client.from('campaigns').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function clearAllBrowserSupabase(client: SupabaseClient): Promise<void> {
  const [r1, r2] = await Promise.all([
    client.from('influencers').delete().neq('id', ''),
    client.from('campaigns').delete().neq('id', ''),
  ]);
  if (r1.error || r2.error) {
    throw new Error((r1.error || r2.error)?.message || 'Unable to erase database records.');
  }
}

export async function uploadVideoBrowserSupabase(
  client: SupabaseClient,
  file: File,
  companyId: string,
  recordId?: string
): Promise<{ url: string; path: string }> {
  const maxBytes = 50 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('Video file must be 50 MB or smaller.');
  }
  const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  const ext = extMatch && ['mp4', 'mov', 'webm', 'avi', 'mkv', 'mpeg', 'm4v'].includes(extMatch[1])
    ? extMatch[1]
    : 'mp4';
  const safeRecordId = (recordId || createId('vid')).replace(/[^a-zA-Z0-9_-]/g, '');
  const objectPath = `${companyId}/${safeRecordId}-${Date.now()}.${ext}`;

  const { error } = await client.storage
    .from('influencer-videos')
    .upload(objectPath, file, {
      contentType: file.type || 'video/mp4',
      upsert: true,
    });

  if (error) {
    if (/bucket.*not found|row-level security|42501|permission/i.test(error.message || '')) {
      throw new Error(
        'Supabase Storage bucket/permission missing. Run the latest supabase/schema.sql in Supabase SQL Editor.'
      );
    }
    throw new Error(error.message || 'Unable to upload video to Supabase Storage.');
  }

  const { data } = client.storage.from('influencer-videos').getPublicUrl(objectPath);
  return { url: data.publicUrl, path: objectPath };
}

export async function compressQrImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read QR code image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid QR code image format.'));
      img.onload = () => {
        const maxSide = 480;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || 300) * scale));
        const height = Math.max(1, Math.round((img.height || 300) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Unable to process QR code image.'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const webpUrl = canvas.toDataURL('image/webp', 0.85);
        if (webpUrl.length <= 180000) {
          resolve(webpUrl);
          return;
        }
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadQrBrowserSupabase(
  client: SupabaseClient,
  file: File,
  companyId: string,
  recordId?: string
): Promise<{ url: string; path: string }> {
  const maxBytes = 10 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('QR code image must be 10 MB or smaller.');
  }
  const extMatch = file.name.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  const ext = extMatch && ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(extMatch[1])
    ? extMatch[1]
    : 'png';
  const safeRecordId = (recordId || createId('qr')).replace(/[^a-zA-Z0-9_-]/g, '');
  const objectPath = `${companyId}/${safeRecordId}-${Date.now()}.${ext}`;

  const { error } = await client.storage
    .from('payment-qr-codes')
    .upload(objectPath, file, {
      contentType: file.type || 'image/png',
      upsert: true,
    });

  if (error) {
    if (/bucket.*not found|row-level security|42501|permission/i.test(error.message || '')) {
      // Fallback to compact embedded image if storage bucket hasn't been created yet
      const compactUrl = await compressQrImageToDataUrl(file);
      return { url: compactUrl, path: '' };
    }
    throw new Error(error.message || 'Unable to upload QR code image.');
  }

  const { data } = client.storage.from('payment-qr-codes').getPublicUrl(objectPath);
  return { url: data.publicUrl, path: objectPath };
}

export async function verifyEditPinBrowserSupabase(
  client: SupabaseClient,
  pin: string,
  fallbackPin: string
): Promise<boolean> {
  const cleanPin = pin.trim();
  if (!cleanPin) return false;

  const { data, error } = await client
    .from('workspace_settings')
    .select('edit_pin')
    .eq('id', 'default')
    .maybeSingle();

  if (error) {
    // Table not provisioned yet -> gracefully fall back
    return cleanPin === fallbackPin;
  }

  const activePin = typeof data?.edit_pin === 'string' && data.edit_pin.trim()
    ? data.edit_pin.trim()
    : fallbackPin;
  return cleanPin === activePin;
}

export async function saveEditPinBrowserSupabase(
  client: SupabaseClient,
  currentPin: string,
  newPin: string,
  fallbackPin: string
): Promise<{ synced: boolean }> {
  const cleanNew = newPin.trim();
  if (cleanNew.length < 4 || cleanNew.length > 12) {
    throw new Error('New PIN must be between 4 and 12 characters.');
  }

  const { data: existing, error: readErr } = await client
    .from('workspace_settings')
    .select('edit_pin')
    .eq('id', 'default')
    .maybeSingle();

  if (readErr) {
    if (currentPin.trim() !== fallbackPin) {
      throw new Error('Current PIN is incorrect.');
    }
    return { synced: false };
  }

  const activePin = typeof existing?.edit_pin === 'string' && existing.edit_pin.trim()
    ? existing.edit_pin.trim()
    : fallbackPin;

  if (currentPin.trim() !== activePin) {
    throw new Error('Current PIN is incorrect.');
  }

  const { error: upsertErr } = await client.from('workspace_settings').upsert({
    id: 'default',
    edit_pin: cleanNew,
    updated_at: Date.now(),
  });

  if (upsertErr) {
    if (/row-level security|42501|permission/i.test(upsertErr.message || '')) {
      throw new Error(
        'Supabase permission blocked saving PIN. Run the workspace_settings SQL (disable RLS & grant permissions) in Supabase SQL Editor.'
      );
    }
    throw new Error(upsertErr.message || 'Unable to update edit PIN.');
  }

  return { synced: true };
}
