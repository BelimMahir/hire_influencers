import React, { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Loader2, Upload, X } from 'lucide-react';
import { COMPANIES, COMPANY_ORDER, CompanyId, InfluencerInput } from '../types/influencer';
import { getBrowserSupabaseDiagnostics } from '../lib/supabaseClient';
import { downloadCsvImportTemplate, parseInfluencerCsvText } from '../utils/csvImport';
import { formatINR } from '../utils/formatters';

export type DatabaseStatus =
  | 'checking'
  | 'supabase-server'
  | 'supabase-browser'
  | 'error'
  | 'local-only';

interface CsvImportModalProps {
  isOpen: boolean;
  activeCompany: CompanyId;
  dbStatus: DatabaseStatus;
  dbError: string | null;
  onClose: () => void;
  onImport: (records: InfluencerInput[]) => Promise<void>;
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  activeCompany,
  dbStatus,
  dbError,
  onClose,
  onImport,
}) => {
  const [companyId, setCompanyId] = useState<CompanyId>(activeCompany);
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setCompanyId(activeCompany);
      setErrorMsg('');
    }
  }, [isOpen, activeCompany]);

  const parsed = useMemo(() => {
    if (!rawText.trim()) return { records: [], skippedRows: 0, scientificNotationCount: 0 };
    return parseInfluencerCsvText(rawText, companyId);
  }, [rawText, companyId]);

  if (!isOpen) return null;

  const brand = COMPANIES[companyId];
  const isSupabaseConnected = dbStatus === 'supabase-server' || dbStatus === 'supabase-browser';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Please choose a CSV file smaller than 2 MB.');
      return;
    }
    try {
      const text = await file.text();
      setFileName(file.name);
      setRawText(text);
    } catch {
      setErrorMsg('Could not read the selected file.');
    }
  };

  const handleConfirmImport = async () => {
    if (parsed.records.length === 0) {
      setErrorMsg('No valid influencer rows found. Include header row + at least one data row.');
      return;
    }
    setImporting(true);
    setErrorMsg('');
    try {
      await onImport(parsed.records);
      setRawText('');
      setFileName('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to import CSV rows to database.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="csv-import-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${brand.subtleBgClass} ${brand.subtleTextClass}`}>
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 id="csv-import-title" className="text-lg font-semibold text-slate-900 dark:text-white">
                Import CSV / Sheet Data
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Supports your 17-column spreadsheet format (CSV, TSV, or direct Excel / Google Sheets paste).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import modal"
            className="p-2 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Live Database Connection Banner */}
          {isSupabaseConnected ? (
            <div className="p-3 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 flex items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                <strong>Connected to Supabase Database</strong> — imported rows will sync across all desktops and URLs.
              </span>
            </div>
          ) : dbStatus === 'error' ? (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold">Supabase Database Error</p>
                <p>{dbError || 'Check that supabase/schema.sql has been run and RLS/grants allow access.'}</p>
              </div>
            </div>
          ) : (
            (() => {
              const diag = getBrowserSupabaseDiagnostics();
              const missingList = [
                !diag.hasUrl ? 'VITE_SUPABASE_URL' : diag.invalidUrl ? 'valid https:// VITE_SUPABASE_URL' : null,
                !diag.hasKey ? 'VITE_SUPABASE_ANON_KEY' : null,
              ].filter(Boolean);
              return (
                <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-semibold">Local Browser Only — Supabase Not Connected on This URL</p>
                    <p>
                      {missingList.length > 0
                        ? `Missing in this build: ${missingList.join(' & ')}. `
                        : ''}
                      Add <code className="font-mono-tabular">VITE_SUPABASE_URL</code> &amp; <code className="font-mono-tabular">VITE_SUPABASE_ANON_KEY</code> in Netlify (with Secret unchecked &amp; All scopes) and trigger <strong>Clear cache and deploy site</strong>.
                    </p>
                  </div>
                </div>
              );
            })()
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* Target Company */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Import Into Company
              </label>
              <div className="flex flex-wrap gap-2">
                {COMPANY_ORDER.map((id) => {
                  const c = COMPANIES[id];
                  const selected = companyId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setCompanyId(id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                        selected
                          ? `${c.activeButtonClass} border-transparent`
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={downloadCsvImportTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 self-start sm:self-end shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sample 17-Col Template</span>
            </button>
          </div>

          {/* File Upload */}
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <Upload className="w-4 h-4" />
              <span>{fileName ? `Selected: ${fileName}` : 'Upload .CSV / .TSV File'}</span>
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              or paste copied rows from Excel / Google Sheets below
            </span>
          </div>

          {/* Paste Box */}
          <div>
            <label htmlFor="csv-paste-area" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              CSV / Tab-Separated Data
            </label>
            <textarea
              id="csv-paste-area"
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Mode of Payment&#9;POST Date&#9;Day Passed&#9;Influencer Name&#9;Instagram Username&#9;Followers&#9;Number&#9;Campaign&#9;Reel Link&#9;Deal Amount (₹)&#9;Payment Status&#9;INVOICE&#9;Bank Name&#9;IFSC code&#9;Account Number&#9;Full Name&#9;Coupon Code"
              className="w-full px-3.5 py-2.5 text-xs font-mono-tabular bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-slate-900/15"
            />
          </div>

          {/* Live Preview */}
          {parsed.records.length > 0 && (
            <div className="space-y-3">
              {parsed.scientificNotationCount > 0 && (
                <div className="p-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    {parsed.scientificNotationCount} row(s) had Excel scientific format (like <code className="font-mono-tabular">9.2201E+15</code>) and were expanded to full digits. To keep exact trailing digits from Excel, format the Account Number column as <strong>Text</strong> (or paste directly from Google Sheets) before exporting CSV.
                  </span>
                </div>
              )}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    Ready to import {parsed.records.length} influencer{parsed.records.length === 1 ? '' : 's'} into {brand.name}
                  </span>
                  {parsed.skippedRows > 0 && (
                    <span className="text-amber-700 dark:text-amber-400">
                      {parsed.skippedRows} empty row(s) skipped
                    </span>
                  )}
                </div>
                <div className="overflow-x-auto max-h-48">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <th className="py-2 px-3">Influencer</th>
                        <th className="py-2 px-3">Instagram</th>
                        <th className="py-2 px-3">Campaign</th>
                        <th className="py-2 px-3 text-right">Deal</th>
                        <th className="py-2 px-3">Payment</th>
                        <th className="py-2 px-3">Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {parsed.records.slice(0, 8).map((rec, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">{rec.name}</td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{rec.instagramId}</td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{rec.campaignName || '—'}</td>
                          <td className="py-2 px-3 text-right font-mono-tabular text-slate-900 dark:text-white">{formatINR(rec.price)}</td>
                          <td className="py-2 px-3 text-slate-600 dark:text-slate-300">{rec.paymentStatus}</td>
                          <td className="py-2 px-3 font-mono-tabular text-slate-500 dark:text-slate-400">
                            {rec.invoice || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importing || parsed.records.length === 0}
            onClick={handleConfirmImport}
            className={`inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg disabled:opacity-50 ${brand.activeButtonClass}`}
          >
            {importing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {parsed.records.length > 0
                ? `Import ${parsed.records.length} Rows${dbStatus === 'local-only' ? ' (Local Only)' : ''}`
                : 'Import CSV'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
