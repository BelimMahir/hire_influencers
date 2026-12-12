import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Moon,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Sun,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import {
  COMPANIES,
  COMPANY_ORDER,
  CampaignInput,
  CampaignRecord,
  CampaignStatus,
  CompanyId,
  FIELD_LIMITS,
  InfluencerRecord,
  PaymentStatus,
} from '../types/influencer';
import {
  exportInfluencersToCSV,
  formatCompactINR,
  formatINR,
  formatPlainAccountOrPhone,
} from '../utils/formatters';

interface CampaignsViewProps {
  activeCompany: CompanyId;
  campaigns: CampaignRecord[];
  influencers: InfluencerRecord[];
  isEditUnlocked: boolean;
  onRequireUnlock: (action: () => void) => void;
  onCreateCampaign: (input: CampaignInput) => Promise<void>;
  onDeleteCampaign: (campaign: CampaignRecord) => Promise<void>;
  onUpdateCampaignStatus: (campaign: CampaignRecord, status: CampaignStatus) => Promise<void>;
}

export const CampaignsView: React.FC<CampaignsViewProps> = ({
  activeCompany,
  campaigns,
  influencers,
  isEditUnlocked,
  onRequireUnlock,
  onCreateCampaign,
  onDeleteCampaign,
  onUpdateCampaignStatus,
}) => {
  const brand = COMPANIES[activeCompany];
  const guardEdit = (action: () => void) => {
    if (isEditUnlocked) action();
    else onRequireUnlock(action);
  };
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [budget, setBudget] = useState('150000');
  const [targetReels, setTargetReels] = useState('15');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<CampaignStatus>('Active');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onCreateCampaign({
        companyId: activeCompany,
        title: title.trim().slice(0, FIELD_LIMITS.CAMPAIGN_TITLE_MAX),
        budget: Math.max(0, Number(budget) || 0),
        targetReels: Math.max(0, Math.round(Number(targetReels) || 0)),
        status,
        startDate,
      });
      setTitle('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">{brand.name} Campaigns</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track campaign budgets, target reels, and assigned influencers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => guardEdit(() => setShowForm((prev) => !prev))}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${brand.activeButtonClass}`}
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close Form' : 'New Campaign'}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
        >
          <div className="lg:col-span-2">
            <label htmlFor="camp-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Campaign Title *
            </label>
            <input
              id="camp-title"
              type="text"
              required
              maxLength={FIELD_LIMITS.CAMPAIGN_TITLE_MAX}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Q1 Creator Outreach"
              className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
          <div>
            <label htmlFor="camp-budget" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Budget (INR)
            </label>
            <input
              id="camp-budget"
              type="number"
              min={0}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
          <div>
            <label htmlFor="camp-reels" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Target Reels
            </label>
            <input
              id="camp-reels"
              type="number"
              min={0}
              value={targetReels}
              onChange={(e) => setTargetReels(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
            />
          </div>
          <div className="flex items-center gap-2">
            <select
              aria-label="Campaign initial status"
              value={status}
              onChange={(e) => setStatus(e.target.value as CampaignStatus)}
              className="px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            >
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg whitespace-nowrap ${brand.activeButtonClass}`}
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save</span>
            </button>
          </div>
        </form>
      )}

      {campaigns.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No campaigns created for {brand.name}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Create a campaign above to track budgets and influencer deliverables.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {campaigns.map((camp) => {
            const linked = influencers.filter(
              (i) => i.campaignName.toLowerCase() === camp.title.toLowerCase()
            );
            const committedSpend = linked.reduce((s, i) => s + i.price, 0);
            const committedReels = linked.reduce((s, i) => s + i.reelsCount, 0);
            const pct = camp.budget > 0 ? Math.min(100, Math.round((committedSpend / camp.budget) * 100)) : 0;

            return (
              <div
                key={camp.id}
                className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-5 flex flex-col justify-between gap-4`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug">
                      {camp.title}
                    </h3>
                    <button
                      type="button"
                      onClick={() => guardEdit(() => onDeleteCampaign(camp))}
                      aria-label={`Delete ${camp.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{camp.status}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">Started {camp.startDate || 'N/A'}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Committed Spend</span>
                    <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {formatINR(committedSpend)} / {formatINR(camp.budget)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: brand.accentHex }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span className="tabular-nums">{linked.length} hired creators</span>
                    <span className="font-mono-tabular">
                      {committedReels} / {camp.targetReels} reels
                    </span>
                  </div>
                </div>

                {camp.status !== 'Completed' && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        guardEdit(() =>
                          onUpdateCampaignStatus(
                            camp,
                            camp.status === 'Active' ? 'Completed' : 'Active'
                          )
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      {camp.status === 'Active' ? 'Mark Completed' : 'Activate'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface PaymentsViewProps {
  activeCompany: CompanyId;
  influencers: InfluencerRecord[];
  isEditUnlocked: boolean;
  onRequireUnlock: (action: () => void) => void;
  onUpdatePayment: (record: InfluencerRecord, paymentStatus: PaymentStatus) => Promise<void>;
  onUpdatePaymentDetails: (
    record: InfluencerRecord,
    patch: { invoice?: string; qrCodeUrl?: string }
  ) => Promise<void>;
  onUploadQr: (file: File, record: InfluencerRecord) => Promise<string>;
}

const PAYMENT_SORT_ORDER: Record<PaymentStatus, number> = {
  Pending: 0,
  Partial: 1,
  Paid: 2,
};

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  activeCompany,
  influencers,
  isEditUnlocked,
  onRequireUnlock,
  onUpdatePayment,
  onUpdatePaymentDetails,
  onUploadQr,
}) => {
  const brand = COMPANIES[activeCompany];
  const guardEdit = (action: () => void) => {
    if (isEditUnlocked) action();
    else onRequireUnlock(action);
  };
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [invoiceDraft, setInvoiceDraft] = useState('');
  const [savingInvoiceId, setSavingInvoiceId] = useState<string | null>(null);
  const [uploadingQrId, setUploadingQrId] = useState<string | null>(null);
  const [previewQrRecordId, setPreviewQrRecordId] = useState<string | null>(null);
  const [qrTargetRecord, setQrTargetRecord] = useState<InfluencerRecord | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  const totalContracted = influencers.reduce((s, r) => s + r.price, 0);
  const totalPaid = influencers
    .filter((r) => r.paymentStatus === 'Paid')
    .reduce((s, r) => s + r.price, 0);
  const totalPending = totalContracted - totalPaid;

  const sortedInfluencers = useMemo(() => {
    return [...influencers].sort(
      (a, b) =>
        (PAYMENT_SORT_ORDER[a.paymentStatus] ?? 0) -
        (PAYMENT_SORT_ORDER[b.paymentStatus] ?? 0)
    );
  }, [influencers]);

  const previewQrRecord = useMemo(
    () => influencers.find((r) => r.id === previewQrRecordId) || null,
    [influencers, previewQrRecordId]
  );

  const startEditingInvoice = (rec: InfluencerRecord) => {
    guardEdit(() => {
      setPaymentError(null);
      setEditingInvoiceId(rec.id);
      setInvoiceDraft(rec.invoice || '');
    });
  };

  const commitInvoiceEdit = async (rec: InfluencerRecord) => {
    const trimmed = invoiceDraft.trim();
    if (trimmed === (rec.invoice || '').trim()) {
      setEditingInvoiceId(null);
      return;
    }
    setSavingInvoiceId(rec.id);
    setPaymentError(null);
    try {
      await onUpdatePaymentDetails(rec, { invoice: trimmed });
      setEditingInvoiceId(null);
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'Unable to save invoice number.');
    } finally {
      setSavingInvoiceId(null);
    }
  };

  const triggerQrUpload = (rec: InfluencerRecord) => {
    if (!isEditUnlocked) {
      onRequireUnlock(() => {
        setPaymentError('Edit mode unlocked — click Upload QR again to choose your image.');
      });
      return;
    }
    setPaymentError(null);
    setQrTargetRecord(rec);
    qrInputRef.current?.click();
  };

  const handleQrFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const target = qrTargetRecord;
    setQrTargetRecord(null);
    if (!file || !target) return;

    setUploadingQrId(target.id);
    setPaymentError(null);
    try {
      await onUploadQr(file, target);
    } catch (err) {
      setPaymentError(err instanceof Error ? err.message : 'Unable to upload QR code image.');
    } finally {
      setUploadingQrId(null);
    }
  };

  const handleRemoveQr = (rec: InfluencerRecord) => {
    guardEdit(async () => {
      setUploadingQrId(rec.id);
      setPaymentError(null);
      try {
        await onUpdatePaymentDetails(rec, { qrCodeUrl: '' });
        if (previewQrRecordId === rec.id) {
          setPreviewQrRecordId(null);
        }
      } catch (err) {
        setPaymentError(err instanceof Error ? err.message : 'Unable to remove QR code image.');
      } finally {
        setUploadingQrId(null);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{brand.name} Payout Ledger</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Track creator invoice numbers, payment QR codes, and settled payouts.
        </p>
      </div>

      {paymentError && (
        <div className="px-4 py-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3">
          <span>{paymentError}</span>
          <button
            type="button"
            onClick={() => setPaymentError(null)}
            aria-label="Dismiss payment error"
            className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900/50"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <input
        ref={qrInputRef}
        type="file"
        accept="image/*"
        onChange={handleQrFileChange}
        className="hidden"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-5`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total Contracted</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {formatINR(totalContracted)}
          </p>
        </div>
        <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-5`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Paid Out</p>
          <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 font-mono-tabular mt-1">
            {formatINR(totalPaid)}
          </p>
        </div>
        <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-5`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Outstanding / Pending</p>
          <p className="text-2xl font-bold text-amber-700 dark:text-amber-400 font-mono-tabular mt-1">
            {formatINR(totalPending)}
          </p>
        </div>
      </div>

      <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Creator</th>
                <th className="py-3 px-4">Instagram</th>
                <th className="py-3 px-4">Invoice Number</th>
                <th className="py-3 px-4">QR Code</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {sortedInfluencers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 dark:text-slate-400 text-sm">
                    No payout records found for {brand.name}.
                  </td>
                </tr>
              ) : (
                sortedInfluencers.map((rec) => {
                  const isEditingInvoice = editingInvoiceId === rec.id;
                  const isSavingInvoice = savingInvoiceId === rec.id;
                  const isUploadingQr = uploadingQrId === rec.id;

                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{rec.name}</div>
                        <div className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                          {formatPlainAccountOrPhone(rec.phone)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <div>{rec.instagramId}</div>
                        {rec.couponCode && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">Code: {rec.couponCode}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs">
                        {isEditingInvoice ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              autoFocus
                              maxLength={120}
                              value={invoiceDraft}
                              onChange={(e) => setInvoiceDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  commitInvoiceEdit(rec);
                                } else if (e.key === 'Escape') {
                                  setEditingInvoiceId(null);
                                }
                              }}
                              placeholder="INV-001"
                              className="w-36 px-2.5 py-1 text-xs font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-600 rounded-md focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                            />
                            <button
                              type="button"
                              disabled={isSavingInvoice}
                              onClick={() => commitInvoiceEdit(rec)}
                              aria-label="Save invoice number"
                              className="p-1.5 rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              {isSavingInvoice ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Check className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingInvoiceId(null)}
                              aria-label="Cancel invoice edit"
                              className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEditingInvoice(rec)}
                            title="Click to add or edit invoice number"
                            className="group inline-flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
                          >
                            <span
                              className={
                                rec.invoice
                                  ? 'font-mono-tabular font-semibold text-slate-900 dark:text-slate-100'
                                  : 'text-slate-400 dark:text-slate-500'
                              }
                            >
                              {rec.invoice || 'Add invoice'}
                            </span>
                            <Pencil className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {isUploadingQr ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Saving QR...</span>
                          </span>
                        ) : rec.qrCodeUrl ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewQrRecordId(rec.id)}
                              title="Click to view & scan payment QR code"
                              className="inline-flex items-center gap-2 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 transition-colors cursor-pointer"
                            >
                              <img
                                src={rec.qrCodeUrl}
                                alt={`${rec.name} payment QR`}
                                className="w-7 h-7 object-contain rounded bg-white"
                              />
                              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                                View QR
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => triggerQrUpload(rec)}
                              title="Replace QR code image"
                              aria-label={`Replace QR code for ${rec.name}`}
                              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                            >
                              <Upload className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => triggerQrUpload(rec)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Upload QR</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-slate-900 dark:text-white">
                        {formatINR(rec.price)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                            rec.paymentStatus === 'Paid'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : rec.paymentStatus === 'Partial'
                              ? 'text-sky-700 dark:text-sky-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {rec.paymentStatus === 'Paid' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>{rec.paymentStatus}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <select
                          aria-label={`Payment status for ${rec.name}`}
                          value={rec.paymentStatus}
                          onChange={(e) => {
                            const nextPayment = e.target.value as PaymentStatus;
                            guardEdit(() => onUpdatePayment(rec, nextPayment));
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 cursor-pointer"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Partial">Partial</option>
                          <option value="Paid">Paid</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Scannable Payment QR Lightbox Modal */}
      {previewQrRecord && previewQrRecord.qrCodeUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-preview-title"
          onClick={() => setPreviewQrRecordId(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-sm p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 id="qr-preview-title" className="text-base font-bold text-slate-900 dark:text-white">
                  {previewQrRecord.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {previewQrRecord.instagramId}
                  {previewQrRecord.invoice ? ` · Inv: ${previewQrRecord.invoice}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewQrRecordId(null)}
                aria-label="Close QR preview"
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Payable Amount</span>
              <span className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white">
                {formatINR(previewQrRecord.price)}
              </span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-center justify-center">
              <img
                src={previewQrRecord.qrCodeUrl}
                alt={`Payment QR code for ${previewQrRecord.name}`}
                className="w-60 h-60 object-contain"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={uploadingQrId === previewQrRecord.id}
                onClick={() => triggerQrUpload(previewQrRecord)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Replace QR</span>
              </button>

              <div className="flex items-center gap-2">
                <a
                  href={previewQrRecord.qrCodeUrl}
                  download={`${previewQrRecord.name.replace(/\s+/g, '-').toLowerCase()}-qr`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Save</span>
                </a>
                <button
                  type="button"
                  disabled={uploadingQrId === previewQrRecord.id}
                  onClick={() => handleRemoveQr(previewQrRecord)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ReportsViewProps {
  activeCompany: CompanyId;
  allInfluencers: InfluencerRecord[];
}

export const ReportsView: React.FC<ReportsViewProps> = ({ activeCompany, allInfluencers }) => {
  const brand = COMPANIES[activeCompany];
  const companyRecords = allInfluencers.filter((r) => r.companyId === activeCompany);

  const categoryTotals = companyRecords.reduce<Record<string, { count: number; spend: number }>>(
    (acc, item) => {
      const cat = item.category || 'Other';
      if (!acc[cat]) acc[cat] = { count: 0, spend: 0 };
      acc[cat].count += 1;
      acc[cat].spend += item.price;
      return acc;
    },
    {}
  );
  const maxSpend = Math.max(1, ...Object.values(categoryTotals).map((c) => c.spend));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {brand.name} & Group Reports
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Category spend breakdown and cross-company hiring comparison.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Spend Breakdown */}
        <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-5 space-y-4`}>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Spend by Category ({brand.name})
          </h3>
          {Object.keys(categoryTotals).length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-6">
              No creator records yet for {brand.name}.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.entries(categoryTotals).map(([cat, stats]) => (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {cat} ({stats.count})
                    </span>
                    <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                      {formatINR(stats.spend)}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.round((stats.spend / maxSpend) * 100)}%`,
                        backgroundColor: brand.accentHex,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* All 3 Companies Comparison */}
        <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-5 space-y-4`}>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            Group Company Comparison (Live)
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {COMPANY_ORDER.map((id) => {
              const c = COMPANIES[id];
              const list = allInfluencers.filter((r) => r.companyId === id);
              const spend = list.reduce((s, r) => s + r.price, 0);
              const reels = list.reduce((s, r) => s + r.reelsCount, 0);
              return (
                <div key={id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-12 h-10 rounded-lg border flex items-center justify-center shrink-0 overflow-hidden ${
                        c.logoBg === 'dark'
                          ? 'bg-neutral-950 border-neutral-800 px-1'
                          : 'bg-white border-slate-200 p-1'
                      }`}
                    >
                      <img
                        src={c.logoUrl}
                        alt={c.name}
                        referrerPolicy="no-referrer"
                        className={c.chipLogoClass}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {c.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {list.length} creators · {reels} reels
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-tabular text-sm font-bold text-slate-900 dark:text-white shrink-0">
                    {formatCompactINR(spend)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

interface SettingsViewProps {
  activeCompany: CompanyId;
  allInfluencers: InfluencerRecord[];
  onClearAllData: () => void;
  themeMode: 'light' | 'dark';
  onChangeThemeMode: (mode: 'light' | 'dark') => void;
  dbStatus: 'checking' | 'supabase-server' | 'supabase-browser' | 'error' | 'local-only';
  dbError: string | null;
  isEditUnlocked: boolean;
  onRequireUnlock: (action: () => void) => void;
  onLockEditMode: () => void;
  onChangeEditPin: (currentPin: string, newPin: string) => Promise<{ synced: boolean }>;
  isDemoMode: boolean;
  onEnterDemoMode: () => void;
  onExitDemoMode: () => void;
  onResetDemoData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  activeCompany,
  allInfluencers,
  onClearAllData,
  themeMode,
  onChangeThemeMode,
  dbStatus,
  dbError,
  isEditUnlocked,
  onRequireUnlock,
  onLockEditMode,
  onChangeEditPin,
  isDemoMode,
  onEnterDemoMode,
  onExitDemoMode,
  onResetDemoData,
}) => {
  const brand = COMPANIES[activeCompany];
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedDemoUrl, setCopiedDemoUrl] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinMsg, setPinMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const demoShareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?demo=true`
      : '/?demo=true';

  const handleCopyDemoUrl = async () => {
    try {
      await navigator.clipboard.writeText(demoShareUrl);
      setCopiedDemoUrl(true);
      setTimeout(() => setCopiedDemoUrl(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  React.useEffect(() => {
    if (!isEditUnlocked) {
      setConfirmClear(false);
    }
  }, [isEditUnlocked]);

  const handleSavePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    if (!currentPinInput.trim() || !newPinInput.trim()) {
      setPinMsg({ type: 'err', text: 'Enter both current PIN and new PIN.' });
      return;
    }
    if (newPinInput.trim().length < 4 || newPinInput.trim().length > 12) {
      setPinMsg({ type: 'err', text: 'New PIN must be 4 to 12 characters long.' });
      return;
    }
    setSavingPin(true);
    try {
      const res = await onChangeEditPin(currentPinInput.trim(), newPinInput.trim());
      setCurrentPinInput('');
      setNewPinInput('');
      setPinMsg({
        type: 'ok',
        text: res.synced
          ? 'Edit PIN updated and synced across all devices.'
          : 'Edit PIN updated for this browser (run workspace_settings SQL to sync across all devices).',
      });
    } catch (err) {
      setPinMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update edit PIN.',
      });
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Workspace Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          View-only edit PIN protection, appearance, data export, and workspace storage management.
        </p>
      </div>

      {/* Shareable Demo Dashboard Card */}
      <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-6 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <ExternalLink className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>Resume &amp; Portfolio Demo Dashboard</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Share this isolated demo link on your resume or with recruiters. It loads realistic sample creators &amp; campaigns across all 3 brands without exposing or modifying your live Supabase database.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isDemoMode ? (
              <>
                <button
                  type="button"
                  onClick={onResetDemoData}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Sample Data</span>
                </button>
                <button
                  type="button"
                  onClick={onExitDemoMode}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${brand.activeButtonClass}`}
                >
                  <span>Exit Demo</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onEnterDemoMode}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg cursor-pointer ${brand.activeButtonClass}`}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Demo Dashboard</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
          <input
            type="text"
            readOnly
            value={demoShareUrl}
            aria-label="Shareable demo dashboard URL"
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 px-3 py-2 text-xs font-mono-tabular bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none"
          />
          <button
            type="button"
            onClick={handleCopyDemoUrl}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 shrink-0 cursor-pointer"
          >
            {copiedDemoUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Copied Demo Link</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Demo Link</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* View-Only & Edit PIN Card */}
      <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-6 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-slate-500 dark:text-slate-400" />
              <span>View-Only Mode &amp; Edit PIN</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditUnlocked
                ? 'Edit mode is currently unlocked for this browser session. Lock anytime so viewers cannot edit or delete data.'
                : 'Workspace is locked in View-Only mode. Anyone can view data and download videos; editing requires the admin PIN.'}
            </p>
          </div>
          {isEditUnlocked ? (
            <button
              type="button"
              onClick={onLockEditMode}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/50 shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock to View-Only</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRequireUnlock(() => {})}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg shrink-0 cursor-pointer ${brand.activeButtonClass}`}
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Unlock with PIN</span>
            </button>
          )}
        </div>

        {isEditUnlocked && (
          <form onSubmit={handleSavePinSubmit} className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Change Admin Edit PIN
            </p>
            {pinMsg && (
              <div
                className={`p-2.5 rounded-lg text-xs font-medium border ${
                  pinMsg.type === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300'
                }`}
              >
                {pinMsg.text}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="pin-current" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Current PIN
                </label>
                <input
                  id="pin-current"
                  type="password"
                  inputMode="numeric"
                  maxLength={12}
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="Current PIN"
                  className="w-full px-3 py-2 text-xs font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
              <div>
                <label htmlFor="pin-new" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  New PIN (4–12 chars)
                </label>
                <input
                  id="pin-new"
                  type="password"
                  inputMode="numeric"
                  maxLength={12}
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="New PIN"
                  className="w-full px-3 py-2 text-xs font-mono-tabular bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
              </div>
              <button
                type="submit"
                disabled={savingPin}
                className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg disabled:opacity-60 cursor-pointer ${brand.activeButtonClass}`}
              >
                {savingPin && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Update PIN</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Appearance & Theme Card */}
      <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-6 space-y-4`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Appearance & Theme
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Switch between Light and Dark mode. Company colors adapt automatically when toggling AI Clap Studio, CFO Yantra, and Talent Paw.
            </p>
          </div>
          <div
            role="group"
            aria-label="Theme mode"
            className="inline-flex items-center p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shrink-0"
          >
            <button
              type="button"
              onClick={() => onChangeThemeMode('light')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                themeMode === 'light'
                  ? `${brand.activeButtonClass} shadow-sm`
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeThemeMode('dark')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                themeMode === 'dark'
                  ? `${brand.activeButtonClass} shadow-sm`
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              <span>Dark</span>
            </button>
          </div>
        </div>
      </div>

      <div className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-6 space-y-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div
            className={`w-64 h-32 rounded-xl border flex items-center justify-center shrink-0 overflow-hidden ${
              brand.logoBg === 'dark'
                ? 'bg-neutral-950 border-neutral-800 px-3'
                : 'bg-white border-slate-200 p-3'
            }`}
          >
            <img
              src={brand.logoUrl}
              alt={`${brand.name} logo`}
              referrerPolicy="no-referrer"
              className={brand.sidebarLogoClass}
            />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">{brand.name}</h3>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{brand.tagline}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{brand.description}</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-2">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">Workspace Storage</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isDemoMode
                ? 'Interactive Demo Mode — running on isolated sample data (zero live database changes).'
                : dbStatus === 'supabase-server' || dbStatus === 'supabase-browser'
                ? 'Connected to Supabase PostgreSQL — all changes and CSV imports sync across devices.'
                : dbStatus === 'error'
                ? `Supabase connection error: ${dbError || 'Check table permissions/schema.'}`
                : 'Local browser storage only — add VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY in Netlify (without Secret flag) and redeploy with Clear cache and deploy site.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => exportInfluencersToCSV(allInfluencers, 'All-Companies')}
              disabled={allInfluencers.length === 0}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export All Companies CSV</span>
            </button>

            {isEditUnlocked && (
              confirmClear ? (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllData();
                      setConfirmClear(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Erase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Erase All Data</span>
                </button>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
