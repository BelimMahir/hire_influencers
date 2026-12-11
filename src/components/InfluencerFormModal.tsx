import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, QrCode, Trash2, Upload, X } from 'lucide-react';
import {
  COMPANIES,
  COMPANY_ORDER,
  CompanyId,
  FIELD_LIMITS,
  InfluencerInput,
  InfluencerRecord,
  InfluencerStatus,
  PaymentStatus,
} from '../types/influencer';
import { formatPlainAccountOrPhone } from '../utils/formatters';

interface InfluencerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: InfluencerInput, existingId?: string) => Promise<void>;
  onDelete?: (record: InfluencerRecord) => Promise<void>;
  onUploadVideo: (file: File, companyId: CompanyId, recordId?: string) => Promise<string>;
  onUploadQr: (file: File, companyId: CompanyId, recordId?: string) => Promise<string>;
  activeCompany: CompanyId;
  editingRecord: InfluencerRecord | null;
  availableCampaigns: string[];
}

const CATEGORIES = [
  'Lifestyle',
  'Tech & AI',
  'Finance',
  'Fashion',
  'Business Growth',
  'Filmmaking',
  'Education',
  'Fitness',
  'Food',
  'Gaming',
  'Travel',
  'Beauty',
];

const STATUS_OPTIONS: InfluencerStatus[] = ['Active', 'On Going', 'Pending', 'Completed'];
const PAYMENT_OPTIONS: PaymentStatus[] = ['Pending', 'Partial', 'Paid'];

export const InfluencerFormModal: React.FC<InfluencerFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onDelete,
  onUploadVideo,
  onUploadQr,
  activeCompany,
  editingRecord,
  availableCampaigns,
}) => {
  const [companyId, setCompanyId] = useState<CompanyId>(activeCompany);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Lifestyle');
  const [instagramId, setInstagramId] = useState('');
  const [phone, setPhone] = useState('');
  const [price, setPrice] = useState('18000');
  const [reelsCount, setReelsCount] = useState('3');
  const [postsCount, setPostsCount] = useState('1');
  const [reelLink, setReelLink] = useState('');
  const [videoDownloadUrl, setVideoDownloadUrl] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [status, setStatus] = useState<InfluencerStatus>('Active');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Pending');
  const [campaignName, setCampaignName] = useState('');
  const [invoice, setInvoice] = useState('');
  const [adCode, setAdCode] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [uploadingQr, setUploadingQr] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);
  const lastEditIdRef = useRef<string | null>(null);
  const latestDefaultCampaignRef = useRef(availableCampaigns[0] || '');
  latestDefaultCampaignRef.current = availableCampaigns[0] || '';

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      lastEditIdRef.current = null;
      return;
    }

    const currentEditId = editingRecord?.id ?? null;
    const justOpened = !wasOpenRef.current;
    const recordChanged = currentEditId !== lastEditIdRef.current;
    if (!justOpened && !recordChanged) {
      return;
    }

    wasOpenRef.current = true;
    lastEditIdRef.current = currentEditId;

    setErrorMsg('');
    setUploadedFileName('');
    setUploadingVideo(false);
    setUploadingQr(false);
    setConfirmDelete(false);
    if (editingRecord) {
      setCompanyId(editingRecord.companyId);
      setName(editingRecord.name);
      setCategory(editingRecord.category);
      setInstagramId(editingRecord.instagramId);
      setPhone(formatPlainAccountOrPhone(editingRecord.phone));
      setPrice(String(editingRecord.price));
      setReelsCount(String(editingRecord.reelsCount));
      setPostsCount(String(editingRecord.postsCount));
      setReelLink(editingRecord.reelLink);
      setVideoDownloadUrl(editingRecord.videoDownloadUrl);
      setStatus(editingRecord.status);
      setPaymentStatus(editingRecord.paymentStatus);
      setCampaignName(editingRecord.campaignName);
      setInvoice(editingRecord.invoice || '');
      setAdCode(editingRecord.adCode || '');
      setQrCodeUrl(editingRecord.qrCodeUrl || '');
      setNotes(editingRecord.notes);
    } else {
      setCompanyId(activeCompany);
      setName('');
      setCategory(activeCompany === 'cfo-yantra' ? 'Finance' : activeCompany === 'ai-clap-studio' ? 'Tech & AI' : 'Lifestyle');
      setInstagramId('');
      setPhone('+91 ');
      setPrice('20000');
      setReelsCount('4');
      setPostsCount('1');
      setReelLink('');
      setVideoDownloadUrl('');
      setStatus('Active');
      setPaymentStatus('Pending');
      setCampaignName(latestDefaultCampaignRef.current);
      setInvoice('');
      setAdCode('');
      setQrCodeUrl('');
      setNotes('');
    }
  }, [isOpen, editingRecord, activeCompany]);

  if (!isOpen) return null;

  const brand = COMPANIES[companyId];

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setUploadingVideo(true);
    try {
      const url = await onUploadVideo(file, companyId, editingRecord?.id);
      setVideoDownloadUrl(url);
      setUploadedFileName(file.name);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload video file.');
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleQrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    setUploadingQr(true);
    try {
      const url = await onUploadQr(file, companyId, editingRecord?.id);
      setQrCodeUrl(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload QR code image.');
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Influencer name is required.');
      return;
    }
    if (!instagramId.trim()) {
      setErrorMsg('Instagram ID / handle is required.');
      return;
    }
    if (phone.trim().length < FIELD_LIMITS.PHONE_MIN) {
      setErrorMsg('Please enter a valid phone number (at least 5 characters).');
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          companyId,
          name: name.trim(),
          category: category.trim() || 'Lifestyle',
          instagramId: instagramId.trim(),
          phone: phone.trim(),
          price: Math.max(0, Number(price) || 0),
          reelsCount: Math.max(0, Math.round(Number(reelsCount) || 0)),
          postsCount: Math.max(0, Math.round(Number(postsCount) || 0)),
          reelLink: reelLink.trim(),
          videoDownloadUrl: videoDownloadUrl.trim(),
          status,
          paymentStatus,
          campaignName: campaignName.trim(),
          notes: notes.trim(),
          modeOfPayment: editingRecord?.modeOfPayment || '',
          postDate: editingRecord?.postDate || '',
          dayPassed: editingRecord?.dayPassed || '',
          followers: editingRecord?.followers || '',
          invoice: invoice.trim(),
          bankName: editingRecord?.bankName || '',
          ifscCode: editingRecord?.ifscCode || '',
          accountNumber: formatPlainAccountOrPhone(editingRecord?.accountNumber || ''),
          fullName: editingRecord?.fullName || '',
          couponCode: editingRecord?.couponCode || '',
          adCode: adCode.trim(),
          qrCodeUrl: qrCodeUrl.trim(),
        },
        editingRecord?.id
      );
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save influencer record.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="influencer-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 id="influencer-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              {editingRecord ? 'Edit Influencer Record' : 'Hire New Influencer'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live database entry synced to {brand.name}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Company Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Hiring Company
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {COMPANY_ORDER.map((id) => {
                const c = COMPANIES[id];
                const selected = companyId === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setCompanyId(id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-colors ${
                      selected
                        ? `${c.activeButtonClass} border-transparent`
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`w-8 h-7 rounded-md overflow-hidden flex items-center justify-center shrink-0 border ${
                        c.logoBg === 'dark'
                          ? 'bg-neutral-950 border-neutral-700'
                          : 'bg-white border-slate-200'
                      }`}
                    >
                      <img
                        src={c.logoUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className={c.chipLogoClass}
                      />
                    </span>
                    <span className="text-xs font-semibold truncate">{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inf-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Influencer Name *
              </label>
              <input
                id="inf-name"
                type="text"
                required
                maxLength={FIELD_LIMITS.NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Riya Sharma"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="inf-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Category / Niche *
              </label>
              <select
                id="inf-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inf-ig" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Instagram ID *
              </label>
              <input
                id="inf-ig"
                type="text"
                required
                maxLength={FIELD_LIMITS.INSTAGRAM_MAX}
                value={instagramId}
                onChange={(e) => setInstagramId(e.target.value)}
                placeholder="@riyasharma"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="inf-phone" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Phone Number *
              </label>
              <input
                id="inf-phone"
                type="tel"
                required
                minLength={FIELD_LIMITS.PHONE_MIN}
                maxLength={FIELD_LIMITS.PHONE_MAX}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="inf-price" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Deal Price (INR) *
              </label>
              <input
                id="inf-price"
                type="number"
                min={0}
                max={FIELD_LIMITS.PRICE_MAX}
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="inf-reels" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Reels Count
              </label>
              <input
                id="inf-reels"
                type="number"
                min={0}
                max={FIELD_LIMITS.COUNT_MAX}
                value={reelsCount}
                onChange={(e) => setReelsCount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="inf-posts" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Posts Count
              </label>
              <input
                id="inf-posts"
                type="number"
                min={0}
                max={FIELD_LIMITS.COUNT_MAX}
                value={postsCount}
                onChange={(e) => setPostsCount(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inf-reel-link" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Reel Post Link
              </label>
              <input
                id="inf-reel-link"
                type="url"
                maxLength={FIELD_LIMITS.URL_MAX}
                value={reelLink}
                onChange={(e) => setReelLink(e.target.value)}
                placeholder="https://www.instagram.com/reel/..."
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label htmlFor="inf-video-url" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Reel Video File / Download Link
                </label>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleVideoFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingVideo}
                  onClick={() => videoInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 cursor-pointer"
                >
                  {uploadingVideo ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3" />
                  )}
                  <span>
                    {uploadingVideo
                      ? 'Uploading...'
                      : videoDownloadUrl
                      ? 'Replace Video'
                      : 'Upload Video (50 MB max)'}
                  </span>
                </button>
              </div>
              <input
                id="inf-video-url"
                type="url"
                maxLength={FIELD_LIMITS.URL_MAX}
                value={videoDownloadUrl}
                onChange={(e) => {
                  setVideoDownloadUrl(e.target.value);
                  setUploadedFileName('');
                }}
                placeholder="Upload a video file or paste direct .mp4 link"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
              {videoDownloadUrl && (
                <p className="mt-1 flex items-center gap-1 text-[11px] text-emerald-700 dark:text-emerald-400 truncate">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  <span className="truncate">
                    {uploadedFileName
                      ? `Uploaded: ${uploadedFileName}`
                      : 'Video ready — anyone can click Download to save it'}
                  </span>
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="inf-campaign" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Campaign Name
              </label>
              <input
                id="inf-campaign"
                type="text"
                maxLength={FIELD_LIMITS.CAMPAIGN_NAME_MAX}
                value={campaignName}
                onChange={(e) => setCampaignName(e.target.value)}
                placeholder="e.g. Launch Reels Q4"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
            </div>

            <div>
              <label htmlFor="inf-status" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Workflow Status
              </label>
              <select
                id="inf-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as InfluencerStatus)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inf-payment" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Payment Status
              </label>
              <select
                id="inf-payment"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              >
                {PAYMENT_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="inf-ad-code" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Ad Code (Marketing Team)
              </label>
              <input
                id="inf-ad-code"
                type="text"
                maxLength={160}
                value={adCode}
                onChange={(e) => setAdCode(e.target.value)}
                placeholder="e.g. IG Partnership / Boost Ad Code"
                className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15"
              />
            </div>

            <div>
              <label htmlFor="inf-invoice" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Invoice Number
              </label>
              <input
                id="inf-invoice"
                type="text"
                maxLength={120}
                value={invoice}
                onChange={(e) => setInvoice(e.target.value)}
                placeholder="e.g. INV-2026-001"
                className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Payment QR Code
            </label>
            <input
              ref={qrInputRef}
              type="file"
              accept="image/*"
              onChange={handleQrFileChange}
              className="hidden"
            />
            <div className="flex items-center gap-3">
              {qrCodeUrl && (
                <div className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 bg-white p-1 flex items-center justify-center shrink-0">
                  <img
                    src={qrCodeUrl}
                    alt="Payment QR preview"
                    className="w-full h-full object-contain"
                  />
                </div>
              )}
              <button
                type="button"
                disabled={uploadingQr}
                onClick={() => qrInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 cursor-pointer"
              >
                {uploadingQr ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <QrCode className="w-3.5 h-3.5" />
                )}
                <span>
                  {uploadingQr
                    ? 'Uploading QR...'
                    : qrCodeUrl
                    ? 'Replace QR Image'
                    : 'Upload QR Image'}
                </span>
              </button>
              {qrCodeUrl && !uploadingQr && (
                <button
                  type="button"
                  onClick={() => setQrCodeUrl('')}
                  aria-label="Remove QR code image"
                  className="p-2 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="inf-notes" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Deliverable Notes
            </label>
            <textarea
              id="inf-notes"
              rows={2}
              maxLength={FIELD_LIMITS.NOTES_MAX}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Brief notes on script, posting schedule, or usage rights..."
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400 resize-none"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div>
              {editingRecord && onDelete && (
                confirmDelete ? (
                  <div className="inline-flex items-center gap-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={async () => {
                        setSaving(true);
                        try {
                          await onDelete(editingRecord);
                          onClose();
                        } catch (err) {
                          setErrorMsg(err instanceof Error ? err.message : 'Unable to delete record.');
                        } finally {
                          setSaving(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-60"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Confirm Delete</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingVideo || uploadingQr}
                className={`inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 ${brand.activeButtonClass}`}
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{editingRecord ? 'Save Changes' : 'Save Influencer Record'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
