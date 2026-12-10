import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Moon,
  Plus,
  Sun,
  Trash2,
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
import { exportInfluencersToCSV, formatCompactINR, formatINR } from '../utils/formatters';

interface CampaignsViewProps {
  activeCompany: CompanyId;
  campaigns: CampaignRecord[];
  influencers: InfluencerRecord[];
  onCreateCampaign: (input: CampaignInput) => Promise<void>;
  onDeleteCampaign: (campaign: CampaignRecord) => Promise<void>;
  onUpdateCampaignStatus: (campaign: CampaignRecord, status: CampaignStatus) => Promise<void>;
}

export const CampaignsView: React.FC<CampaignsViewProps> = ({
  activeCompany,
  campaigns,
  influencers,
  onCreateCampaign,
  onDeleteCampaign,
  onUpdateCampaignStatus,
}) => {
  const brand = COMPANIES[activeCompany];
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
          onClick={() => setShowForm((prev) => !prev)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${brand.activeButtonClass}`}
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
                      onClick={() => onDeleteCampaign(camp)}
                      aria-label={`Delete ${camp.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors"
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
                        onUpdateCampaignStatus(
                          camp,
                          camp.status === 'Active' ? 'Completed' : 'Active'
                        )
                      }
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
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
  onUpdatePayment: (record: InfluencerRecord, paymentStatus: PaymentStatus) => Promise<void>;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  activeCompany,
  influencers,
  onUpdatePayment,
}) => {
  const brand = COMPANIES[activeCompany];
  const totalContracted = influencers.reduce((s, r) => s + r.price, 0);
  const totalPaid = influencers
    .filter((r) => r.paymentStatus === 'Paid')
    .reduce((s, r) => s + r.price, 0);
  const totalPending = totalContracted - totalPaid;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{brand.name} Payout Ledger</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Track creator invoices, partial advances, and settled payouts.
        </p>
      </div>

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
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <th className="py-3 px-4">Creator</th>
                <th className="py-3 px-4">Instagram</th>
                <th className="py-3 px-4">Bank & Payout Details</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Payment Status</th>
                <th className="py-3 px-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              {influencers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500 dark:text-slate-400 text-sm">
                    No payout records found for {brand.name}.
                  </td>
                </tr>
              ) : (
                influencers.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{rec.name}</div>
                        <div className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">{rec.phone}</div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <div>{rec.instagramId}</div>
                        {rec.couponCode && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">Code: {rec.couponCode}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                        <div>
                          {[rec.modeOfPayment, rec.invoice ? `Inv: ${rec.invoice}` : '']
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </div>
                        {(rec.bankName || rec.ifscCode || rec.accountNumber) && (
                          <div className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                            {[rec.bankName, rec.ifscCode, rec.accountNumber].filter(Boolean).join(' · ')}
                          </div>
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
                          onChange={(e) =>
                            onUpdatePayment(rec, e.target.value as PaymentStatus)
                          }
                          className="px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Partial">Partial</option>
                          <option value="Paid">Paid</option>
                        </select>
                      </td>
                    </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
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
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  activeCompany,
  allInfluencers,
  onClearAllData,
  themeMode,
  onChangeThemeMode,
  dbStatus,
  dbError,
}) => {
  const brand = COMPANIES[activeCompany];
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Workspace Settings</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Brand theme, light/dark appearance, data export, and workspace storage management.
        </p>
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
              {dbStatus === 'supabase-server' || dbStatus === 'supabase-browser'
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

            {confirmClear ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllData();
                    setConfirmClear(false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-rose-600 rounded-lg hover:bg-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Confirm Erase</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-950"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Erase All Data</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
