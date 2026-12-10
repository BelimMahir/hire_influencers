import { InfluencerRecord } from '../types/influencer';

/**
 * Attempts a direct browser download for a video URL, or generates a valid
 * WebM reel preview clip when no external file URL is provided.
 */
export async function downloadReelAsset(record: InfluencerRecord): Promise<'direct' | 'opened' | 'preview'> {
  const cleanFileName = `${record.instagramId.replace(/^@/, '')}-${record.companyId}-reel`;
  const url = record.videoDownloadUrl?.trim();

  if (url && /^https?:\/\//i.test(url)) {
    try {
      const response = await fetch(url, { mode: 'cors' });
      if (response.ok) {
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = `${cleanFileName}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(objectUrl);
        return 'direct';
      }
    } catch {
      // Cross-origin server blocked fetch; fall back to opening link directly
    }

    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.download = `${cleanFileName}.mp4`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return 'opened';
  }

  // Fallback: generate a clean 2-second WebM deliverable card clip locally
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1280;
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof MediaRecorder === 'undefined') {
    const summary = [
      `Creator: ${record.name} (${record.instagramId})`,
      `Company: ${record.companyId}`,
      `Campaign: ${record.campaignName || 'Influencer Collaboration'}`,
      `Deliverables: ${record.reelsCount} Reels, ${record.postsCount} Posts`,
      `Reel Link: ${record.reelLink || 'Not added yet'}`,
    ].join('\n');
    const blob = new Blob([summary], { type: 'text/plain;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = `${cleanFileName}-deliverable.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(objectUrl);
    return 'preview';
  }

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = `${cleanFileName}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
      resolve('preview');
    };

    recorder.start();
    let frame = 0;
    const totalFrames = 45;
    const draw = () => {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px sans-serif';
      ctx.fillText(record.name, 64, 520);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '28px monospace';
      ctx.fillText(record.instagramId, 64, 575);
      ctx.fillStyle = '#38bdf8';
      ctx.font = '26px sans-serif';
      ctx.fillText(`${record.reelsCount} Reels · ${record.postsCount} Posts`, 64, 640);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '22px sans-serif';
      ctx.fillText(record.campaignName || 'Influencer Deliverable', 64, 700);
      frame += 1;
      if (frame < totalFrames) {
        requestAnimationFrame(draw);
      } else {
        recorder.stop();
      }
    };
    draw();
  });
}
