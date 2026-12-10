import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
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

interface InfluencerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: InfluencerInput, existingId?: string) => Promise<void>;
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
  const [status, setStatus] = useState<InfluencerStatus>('Active');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('Pending');
  const [campaignName, setCampaignName] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg('');
    if (editingRecord) {
      setCompanyId(editingRecord.companyId);
      setName(editingRecord.name);
      setCategory(editingRecord.category);
      setInstagramId(editingRecord.instagramId);
      setPhone(editingRecord.phone);
      setPrice(String(editingRecord.price));
      setReelsCount(String(editingRecord.reelsCount));
      setPostsCount(String(editingRecord.postsCount));
      setReelLink(editingRecord.reelLink);
      setVideoDownloadUrl(editingRecord.videoDownloadUrl);
      setStatus(editingRecord.status);
      setPaymentStatus(editingRecord.paymentStatus);
      setCampaignName(editingRecord.campaignName);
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
      setCampaignName(availableCampaigns[0] || '');
      setNotes('');
    }
  }, [isOpen, editingRecord, activeCompany, availableCampaigns]);

  if (!isOpen) return null;

  const brand = COMPANIES[companyId];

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
          invoice: editingRecord?.invoice || '',
          bankName: editingRecord?.bankName || '',
          ifscCode: editingRecord?.ifscCode || '',
          accountNumber: editingRecord?.accountNumber || '',
          fullName: editingRecord?.fullName || '',
          couponCode: editingRecord?.couponCode || '',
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
              <label htmlFor="inf-video-url" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Reel Video Download Link (.mp4 / Drive)
              </label>
              <input
                id="inf-video-url"
                type="url"
                maxLength={FIELD_LIMITS.URL_MAX}
                value={videoDownloadUrl}
                onChange={(e) => setVideoDownloadUrl(e.target.value)}
                placeholder="https://cdn.example.com/reel.mp4"
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 focus:border-slate-400"
              />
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

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap disabled:opacity-60 ${brand.activeButtonClass}`}
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingRecord ? 'Save Changes' : 'Save Influencer Record'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
