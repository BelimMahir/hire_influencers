import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  Loader2,
  Pencil,
  Plus,
  Search,
  Upload,
} from 'lucide-react';
import {
  COMPANIES,
  CompanyId,
  InfluencerRecord,
  InfluencerStatus,
} from '../types/influencer';
import {
  exportInfluencersToCSV,
  formatINR,
  formatPlainAccountOrPhone,
  getInitials,
  getInstagramProfileUrl,
} from '../utils/formatters';
import { downloadReelAsset } from '../utils/videoDownload';

interface InfluencerTableProps {
  activeCompany: CompanyId;
  records: InfluencerRecord[];
  loading: boolean;
  isEditUnlocked: boolean;
  onRequireUnlock: (action: () => void) => void;
  onEdit: (record: InfluencerRecord) => void;
  onQuickStatus: (record: InfluencerRecord, status: InfluencerStatus) => Promise<void>;
  onUploadVideo: (file: File, record: InfluencerRecord) => Promise<string>;
  onOpenHireModal: () => void;
  onOpenImportModal: () => void;
}

const PAGE_SIZE_OPTIONS = [10, 20, 30] as const;

const STATUS_OPTIONS: InfluencerStatus[] = ['Active', 'On Going', 'Pending', 'Completed'];

const STATUS_SELECT_CLASS: Record<InfluencerStatus, string> = {
  Active:
    'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800',
  'On Going':
    'text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800',
  Pending:
    'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800',
  Completed:
    'text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 border-violet-200 dark:border-violet-800',
};

export const InfluencerTable: React.FC<InfluencerTableProps> = ({
  activeCompany,
  records,
  loading,
  isEditUnlocked,
  onRequireUnlock,
  onEdit,
  onQuickStatus,
  onUploadVideo,
  onOpenHireModal,
  onOpenImportModal,
}) => {
  const brand = COMPANIES[activeCompany];
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAdCodeId, setCopiedAdCodeId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const rowVideoInputRef = useRef<HTMLInputElement | null>(null);
  const targetUploadRecordRef = useRef<InfluencerRecord | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const categories = useMemo(() => {
    const unique = Array.from(new Set(records.map((r) => r.category).filter(Boolean)));
    return unique.sort();
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    const cutoff =
      dateFilter === '7d'
        ? now - 7 * 86400000
        : dateFilter === '30d'
        ? now - 30 * 86400000
        : 0;

    return records.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (cutoff > 0 && item.createdAt) {
        if (item.createdAt < cutoff) return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.instagramId.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.campaignName.toLowerCase().includes(q) ||
        (item.couponCode || '').toLowerCase().includes(q) ||
        (item.adCode || '').toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, categoryFilter, statusFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedRecords = filteredRecords.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const handleCopyPhone = async (record: InfluencerRecord) => {
    const cleanPhone = formatPlainAccountOrPhone(record.phone);
    try {
      await navigator.clipboard.writeText(cleanPhone);
      setCopiedId(record.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast(`Phone: ${cleanPhone}`);
    }
  };

  const handleCopyAdCode = async (record: InfluencerRecord) => {
    const code = (record.adCode || '').trim();
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedAdCodeId(record.id);
      setTimeout(() => setCopiedAdCodeId(null), 1600);
    } catch {
      showToast(`Ad Code: ${code}`);
    }
  };

  const guardEdit = (action: () => void) => {
    if (isEditUnlocked) {
      action();
    } else {
      onRequireUnlock(action);
    }
  };

  const handleTriggerRowUpload = (record: InfluencerRecord) => {
    if (!isEditUnlocked) {
      onRequireUnlock(() => {
        showToast(`Edit mode unlocked — click Upload Video for ${record.name} to select a file.`);
      });
      return;
    }
    targetUploadRecordRef.current = record;
    rowVideoInputRef.current?.click();
  };

  const handleRowVideoSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const record = targetUploadRecordRef.current;
    targetUploadRecordRef.current = null;
    if (!file || !record) return;

    setUploadingId(record.id);
    try {
      await onUploadVideo(file, record);
      showToast(`Video uploaded for ${record.name} — ready to download on all desktops`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to upload video file.');
    } finally {
      setUploadingId(null);
    }
  };

  const handleDownloadVideo = async (record: InfluencerRecord) => {
    if (!record.videoDownloadUrl) {
      handleTriggerRowUpload(record);
      return;
    }
    setDownloadingId(record.id);
    try {
      const mode = await downloadReelAsset(record);
      if (mode === 'direct') {
        showToast(`Downloaded video for ${record.name}`);
      } else if (mode === 'opened') {
        showToast(`Downloading video for ${record.name}`);
      } else {
        handleTriggerRowUpload(record);
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const handleOpenReelLink = (record: InfluencerRecord) => {
    const link = record.reelLink?.trim();
    if (link && /^https?:\/\//i.test(link)) {
      const anchor = document.createElement('a');
      anchor.href = link;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } else {
      guardEdit(() => onEdit(record));
    }
  };

  return (
    <section
      aria-label={`${brand.name} influencer directory`}
      className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl overflow-hidden transition-colors duration-200`}
    >
      <input
        ref={rowVideoInputRef}
        type="file"
        accept="video/*"
        onChange={handleRowVideoSelected}
        className="hidden"
      />
      {/* Table Filter Toolbar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, Instagram ID, phone, or ad code..."
            aria-label="Search influencers"
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-white/15 focus:border-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="On Going">On Going</option>
            <option value="Pending">Pending</option>
            <option value="Completed">Completed</option>
          </select>

          <select
            aria-label="Filter by date range"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value as 'all' | '7d' | '30d');
              setPage(1);
            }}
            className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/10"
          >
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          <button
            type="button"
            onClick={() => guardEdit(onOpenImportModal)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import CSV</span>
          </button>

          <button
            type="button"
            onClick={() => exportInfluencersToCSV(filteredRecords, brand.name)}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {toastMsg && (
        <div className="px-4 py-2 bg-slate-900 text-white text-xs font-medium flex items-center justify-between">
          <span>{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-slate-300 hover:text-white text-xs"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="p-6 space-y-3" aria-busy="true">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-12 bg-slate-100 dark:bg-slate-800 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : filteredRecords.length === 0 ? (
        /* Empty State */
        <div className="py-16 px-6 text-center max-w-md mx-auto space-y-4">
          <div className="space-y-1.5">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              {records.length === 0
                ? `No influencers hired for ${brand.name} yet`
                : 'No matching influencer records'}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {records.length === 0
                ? 'Start adding influencers you are hiring for this company using the button below.'
                : 'Try adjusting your search text, category, or status filters.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => guardEdit(onOpenHireModal)}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${brand.activeButtonClass}`}
            >
              <Plus className="w-4 h-4" />
              <span>Hire First Influencer</span>
            </button>
            <button
              type="button"
              onClick={() => guardEdit(onOpenImportModal)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>Import CSV</span>
            </button>
          </div>
        </div>
      ) : (
        /* Populated Table */
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1140px]">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Influencer</th>
                  <th className="py-3 px-4">Instagram</th>
                  <th className="py-3 px-4">Phone Number</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-3 text-right">Reels</th>
                  <th className="py-3 px-4">Reel Link</th>
                  <th className="py-3 px-4">Video Download</th>
                  <th className="py-3 px-4">Ad Code</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {paginatedRecords.map((record) => {
                  const statusSelectClass =
                    STATUS_SELECT_CLASS[record.status] || STATUS_SELECT_CLASS.Active;

                  return (
                    <tr
                      key={record.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors duration-100"
                    >
                      {/* Influencer Name & Category */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${brand.subtleBgClass} ${brand.subtleTextClass}`}
                          >
                            {getInitials(record.name)}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              disabled={!isEditUnlocked}
                              onClick={() => guardEdit(() => onEdit(record))}
                              title={isEditUnlocked ? 'Edit influencer details' : 'View-Only mode — unlock Edit Mode to edit'}
                              className={`font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[170px] block text-left ${
                                isEditUnlocked ? 'hover:underline cursor-pointer' : 'cursor-default'
                              }`}
                            >
                              {record.name}
                            </button>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[170px]">
                              {record.category}
                              {record.campaignName ? ` · ${record.campaignName}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Instagram ID */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="space-y-0.5">
                          <a
                            href={getInstagramProfileUrl(record.instagramId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:underline"
                          >
                            <Instagram className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                            <span>{record.instagramId}</span>
                          </a>
                          {(record.followers || record.couponCode) && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {[record.followers ? `${record.followers} followers` : '', record.couponCode ? `Code: ${record.couponCode}` : '']
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Phone Number */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <span className="font-mono-tabular text-xs text-slate-700 dark:text-slate-300">
                            {formatPlainAccountOrPhone(record.phone)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(record)}
                            title="Copy phone number"
                            aria-label={`Copy phone for ${record.name}`}
                            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            {copiedId === record.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* Price */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                          {formatINR(record.price)}
                        </span>
                      </td>

                      {/* Reels */}
                      <td className="py-3 px-3 text-right whitespace-nowrap font-mono-tabular text-slate-700 dark:text-slate-300">
                        {record.reelsCount}
                      </td>

                      {/* Reel Link */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={!isEditUnlocked && !record.reelLink?.trim()}
                          onClick={() => handleOpenReelLink(record)}
                          title={
                            record.reelLink?.trim()
                              ? 'Open reel link'
                              : isEditUnlocked
                              ? 'Add reel link'
                              : 'View-Only mode — unlock Edit Mode to add link'
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-slate-50 dark:disabled:hover:bg-slate-800"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>{record.reelLink ? 'View Link' : 'Add Link'}</span>
                        </button>
                      </td>

                      {/* Video Download / Upload */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {uploadingId === record.id ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Uploading...</span>
                          </span>
                        ) : record.videoDownloadUrl ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              disabled={downloadingId === record.id}
                              onClick={() => handleDownloadVideo(record)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap disabled:opacity-60 cursor-pointer"
                            >
                              {downloadingId === record.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Download className="w-3.5 h-3.5" />
                              )}
                              <span>Download</span>
                            </button>
                            <button
                              type="button"
                              disabled={!isEditUnlocked}
                              onClick={() => handleTriggerRowUpload(record)}
                              title={isEditUnlocked ? 'Replace uploaded video' : 'View-Only mode — unlock Edit Mode to replace video'}
                              aria-label={`Replace video for ${record.name}`}
                              className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:border-transparent"
                            >
                              <Upload className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!isEditUnlocked}
                            onClick={() => handleTriggerRowUpload(record)}
                            title={isEditUnlocked ? `Upload video for ${record.name}` : 'View-Only mode — unlock Edit Mode to upload video'}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-slate-800"
                          >
                            <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                            <span>Upload Video</span>
                          </button>
                        )}
                      </td>

                      {/* Ad Code (Marketing Team) */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        {record.adCode?.trim() ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                            <span
                              title={record.adCode}
                              className="font-mono-tabular text-xs font-medium text-slate-800 dark:text-slate-200 truncate max-w-[130px]"
                            >
                              {record.adCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyAdCode(record)}
                              title="Copy ad code"
                              aria-label={`Copy ad code for ${record.name}`}
                              className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            >
                              {copiedAdCodeId === record.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-500" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!isEditUnlocked}
                            onClick={() => guardEdit(() => onEdit(record))}
                            title={isEditUnlocked ? 'Add partnership ad code' : 'View-Only mode — unlock Edit Mode to add ad code'}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg hover:text-slate-800 dark:hover:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:text-slate-500 disabled:hover:border-slate-300"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Add Code</span>
                          </button>
                        )}
                      </td>

                      {/* Status Dropdown */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Status for ${record.name}`}
                          disabled={!isEditUnlocked}
                          value={record.status}
                          title={isEditUnlocked ? `Change status for ${record.name}` : 'View-Only mode — unlock Edit Mode to change status'}
                          onChange={(e) => {
                            const nextStatus = e.target.value as InfluencerStatus;
                            guardEdit(() => onQuickStatus(record, nextStatus));
                          }}
                          className={`px-2.5 py-1.5 text-xs font-semibold border rounded-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-80 focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15 ${statusSelectClass}`}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option
                              key={opt}
                              value={opt}
                              className="bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                            >
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Edit Influencer Info */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={!isEditUnlocked}
                          onClick={() => guardEdit(() => onEdit(record))}
                          title={isEditUnlocked ? `Edit ${record.name}` : 'Disabled in View-Only mode — unlock Edit Mode to edit'}
                          aria-label={`Edit ${record.name}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-slate-800 disabled:hover:text-slate-700 dark:disabled:hover:text-slate-200"
                        >
                          <Pencil className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 items-center justify-items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums sm:justify-self-start">
              Showing {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, filteredRecords.length)} of{' '}
              {filteredRecords.length} influencers
            </span>

            <div className="flex items-center justify-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => {
                const pNum = idx + 1;
                const active = pNum === currentPage;
                return (
                  <button
                    key={pNum}
                    type="button"
                    onClick={() => setPage(pNum)}
                    className={`w-7 h-7 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      active
                        ? brand.activeButtonClass
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {pNum}
                  </button>
                );
              })}
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Next page"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 sm:justify-self-end">
              <span>Show</span>
              <select
                aria-label="Rows per page"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-slate-900/10 dark:focus:ring-white/15"
              >
                {PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>entries</span>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
