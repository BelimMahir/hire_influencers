import { InfluencerRecord } from '../types/influencer';

function inferExtension(url: string, mimeType?: string): string {
  const mime = (mimeType || '').toLowerCase();
  if (mime.includes('quicktime')) return 'mov';
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('x-matroska')) return 'mkv';
  if (mime.includes('x-msvideo')) return 'avi';
  if (mime.includes('mp4')) return 'mp4';

  const cleanPath = url.split('?')[0].split('#')[0];
  const match = cleanPath.toLowerCase().match(/\.([a-z0-9]{2,5})$/);
  if (match && ['mp4', 'mov', 'webm', 'avi', 'mkv', 'mpeg', 'm4v'].includes(match[1])) {
    return match[1];
  }
  return 'mp4';
}

function buildDownloadUrlWithQuery(rawUrl: string, fileName: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.pathname.includes('/storage/v1/object/public/')) {
      parsed.searchParams.set('download', fileName);
      return parsed.toString();
    }
  } catch {
    // Ignore URL parse error
  }
  return rawUrl;
}

/**
 * Downloads the uploaded video file (from Supabase Storage or external link).
 * Returns 'missing' when no video has been uploaded or linked yet.
 */
export async function downloadReelAsset(
  record: InfluencerRecord
): Promise<'direct' | 'opened' | 'missing'> {
  const url = record.videoDownloadUrl?.trim();
  if (!url || !/^https?:\/\//i.test(url)) {
    return 'missing';
  }

  const baseName = `${record.instagramId.replace(/^@/, '') || 'creator'}-${record.companyId}-reel`;
  const ext = inferExtension(url);
  const targetFileName = `${baseName}.${ext}`;

  try {
    const response = await fetch(url, { mode: 'cors' });
    if (response.ok) {
      const blob = await response.blob();
      const finalExt = inferExtension(url, blob.type);
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `${baseName}.${finalExt}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      return 'direct';
    }
  } catch {
    // Cross-origin server blocked fetch; fall back to direct download link
  }

  const downloadHref = buildDownloadUrlWithQuery(url, targetFileName);
  const link = document.createElement('a');
  link.href = downloadHref;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.download = targetFileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  return 'opened';
}
