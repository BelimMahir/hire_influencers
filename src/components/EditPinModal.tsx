import React, { useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, Loader2, Lock, X } from 'lucide-react';
import { COMPANIES, CompanyId } from '../types/influencer';

interface EditPinModalProps {
  isOpen: boolean;
  activeCompany: CompanyId;
  mode?: 'unlock-edit' | 'exit-demo';
  demoHint?: boolean;
  onClose: () => void;
  onVerifyPin: (pin: string) => Promise<boolean>;
}

export const EditPinModal: React.FC<EditPinModalProps> = ({
  isOpen,
  activeCompany,
  mode = 'unlock-edit',
  demoHint = false,
  onClose,
  onVerifyPin,
}) => {
  const isExitDemo = mode === 'exit-demo';
  const brand = COMPANIES[activeCompany];
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setShowPin(false);
      setErrorMsg('');
      setVerifying(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = pin.trim();
    if (!trimmed) {
      setErrorMsg('Please enter the edit PIN.');
      return;
    }

    setVerifying(true);
    setErrorMsg('');
    try {
      const ok = await onVerifyPin(trimmed);
      if (!ok) {
        setErrorMsg(
          isExitDemo
            ? 'Incorrect PIN. Only the authorized admin can exit demo mode.'
            : 'Incorrect PIN. Only the authorized admin can edit or delete data.'
        );
        setPin('');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to verify PIN.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-pin-modal-title"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-sm overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${brand.subtleBgClass} ${brand.subtleTextClass}`}>
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 id="edit-pin-modal-title" className="text-base font-semibold text-slate-900 dark:text-white">
                {isExitDemo ? 'Exit Demo Mode' : 'Enter Edit PIN'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isExitDemo ? 'Live workspace protection' : 'View-Only protection active'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close PIN modal"
            className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {isExitDemo
              ? 'Enter the admin PIN to leave the demo dashboard and switch back to the live workspace.'
              : 'Anyone can view records and download videos. Enter the admin PIN to unlock editing, uploads, and changes for this session.'}
          </p>

          {demoHint && !isExitDemo && (
            <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
              <span className="font-semibold">Demo Mode Hint:</span> Enter Demo PIN{' '}
              <span className="font-mono-tabular font-bold">1234</span> to unlock Edit Mode and test adding or editing data.
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs font-medium text-rose-700 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label htmlFor="admin-edit-pin" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Admin PIN
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-edit-pin"
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                autoFocus
                autoComplete="off"
                maxLength={12}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Enter PIN"
                className="w-full pl-9 pr-10 py-2.5 text-sm font-mono-tabular tracking-widest bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 dark:focus:ring-white/15"
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute right-2 top-1/2 -translate-y-1/2"
              >
                {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={verifying}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg disabled:opacity-60 cursor-pointer ${brand.activeButtonClass}`}
            >
              {verifying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isExitDemo ? 'Exit to Live Workspace' : 'Unlock Editing'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
