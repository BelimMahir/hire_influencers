import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  Loader2,
  MoreHorizontal,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Trash2,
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
  getInitials,
  getInstagramProfileUrl,
} from '../utils/formatters';
import { downloadReelAsset } from '../utils/videoDownload';

interface InfluencerTableProps {
  activeCompany: CompanyId;
  records: InfluencerRecord[];
  loading: boolean;
  onEdit: (record: InfluencerRecord) => void;
  onDelete: (record: InfluencerRecord) => Promise<void>;
  onQuickStatus: (record: InfluencerRecord, status: InfluencerStatus) => Promise<void>;
  onOpenHireModal: () => void;
  onOpenImportModal: () => void;
}

const PAGE_SIZE = 10;

const STATUS_META: Record<
  InfluencerStatus,
  { icon: React.ComponentType<{ className?: string }>; textClass: string }
> = {
  Active: { icon: CheckCircle2, textClass: 'text-emerald-700 dark:text-emerald-400' },
  'On Going': { icon: PlayCircle, textClass: 'text-sky-700 dark:text-sky-400' },
  Pending: { icon: Clock, textClass: 'text-amber-700 dark:text-amber-400' },
  Completed: { icon: CheckCheck, textClass: 'text-slate-600 dark:text-slate-400' },
};

export const InfluencerTable: React.FC<InfluencerTableProps> = ({
  activeCompany,
  records,
  loading,
  onEdit,
  onDelete,
  onQuickStatus,
  onOpenHireModal,
  onOpenImportModal,
}) => {
  const brand = COMPANIES[activeCompany];
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState<'all' | '7d' | '30d'>('all');
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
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
        (item.couponCode || '').toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, categoryFilter, statusFilter, dateFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedRecords = filteredRecords.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleCopyPhone = async (record: InfluencerRecord) => {
    try {
      await navigator.clipboard.writeText(record.phone);
      setCopiedId(record.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      showToast(`Phone: ${record.phone}`);
    }
  };

  const handleDownloadVideo = async (record: InfluencerRecord) => {
    setDownloadingId(record.id);
    try {
      const mode = await downloadReelAsset(record);
      if (mode === 'direct') {
        showToast(`Downloaded reel video for ${record.name}`);
      } else if (mode === 'opened') {
        showToast(`Opened reel video source for ${record.name}`);
      } else {
        showToast(`Downloaded deliverable reel clip for ${record.name}`);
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
      onEdit(record);
    }
  };

  return (
    <section
      aria-label={`${brand.name} influencer directory`}
      className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl overflow-hidden transition-colors duration-200`}
    >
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
            placeholder="Search by name, Instagram ID or phone..."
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
            onClick={onOpenImportModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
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
              onClick={onOpenHireModal}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${brand.activeButtonClass}`}
            >
              <Plus className="w-4 h-4" />
              <span>Hire First Influencer</span>
            </button>
            <button
              type="button"
              onClick={onOpenImportModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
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
            <table className="w-full text-left border-collapse min-w-[1160px]">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <th className="py-3 px-4">Influencer</th>
                  <th className="py-3 px-4">Instagram</th>
                  <th className="py-3 px-4">Phone Number</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-3 text-right">Reels</th>
                  <th className="py-3 px-3 text-right">Posts</th>
                  <th className="py-3 px-4">Reel Link</th>
                  <th className="py-3 px-4">Video Download</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {paginatedRecords.map((record) => {
                  const statusMeta = STATUS_META[record.status] || STATUS_META.Active;
                  const StatusIcon = statusMeta.icon;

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
                            <p className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[160px]">
                              {record.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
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
                            {record.phone}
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

                      {/* Posts */}
                      <td className="py-3 px-3 text-right whitespace-nowrap font-mono-tabular text-slate-700 dark:text-slate-300">
                        {record.postsCount}
                      </td>

                      {/* Reel Link */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenReelLink(record)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          <span>{record.reelLink ? 'View Link' : 'Add Link'}</span>
                        </button>
                      </td>

                      {/* Video Download */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={downloadingId === record.id}
                          onClick={() => handleDownloadVideo(record)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap disabled:opacity-60"
                        >
                          {downloadingId === record.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-600 dark:text-slate-300" />
                          ) : (
                            <Download className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          )}
                          <span>Download</span>
                        </button>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusMeta.textClass}`}>
                          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{record.status}</span>
                        </div>
                      </td>

                      {/* Row Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap relative">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(record)}
                            title="Edit record"
                            aria-label={`Edit ${record.name}`}
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuId(openMenuId === record.id ? null : record.id)
                            }
                            aria-label={`More actions for ${record.name}`}
                            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        </div>

                        {openMenuId === record.id && (
                          <div className="absolute right-4 top-11 z-20 w-44 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg py-1 text-left">
                            <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onQuickStatus(record, 'Active');
                                  }}
                                  className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Mark Active</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onQuickStatus(record, 'On Going');
                                  }}
                                  className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                                >
                                  <PlayCircle className="w-3.5 h-3.5 text-sky-600" />
                                  <span>Mark On Going</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onQuickStatus(record, 'Completed');
                                  }}
                                  className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2"
                                >
                                  <CheckCheck className="w-3.5 h-3.5 text-slate-500" />
                                  <span>Mark Completed</span>
                                </button>
                            </>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                onDelete(record);
                              }}
                              className="w-full px-3 py-1.5 text-xs text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2 border-t border-slate-100 dark:border-slate-700 mt-1 pt-1.5"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete Record</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filteredRecords.length)} of{' '}
              {filteredRecords.length} influencers
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                aria-label="Previous page"
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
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
                    className={`w-7 h-7 rounded-lg text-xs font-semibold tabular-nums transition-colors ${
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
                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
};
