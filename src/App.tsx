import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Menu, Moon, PanelLeftOpen, Plus, RotateCcw, Settings, Sparkles, Sun, Unlock } from 'lucide-react';
import { CompanySwitcher } from './components/CompanySwitcher';
import {
  CampaignsView,
  PaymentsView,
  ReportsView,
  SettingsView,
} from './components/CompanyViews';
import { CsvImportModal, type DatabaseStatus } from './components/CsvImportModal';
import { EditPinModal } from './components/EditPinModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InfluencerFormModal } from './components/InfluencerFormModal';
import { InfluencerTable } from './components/InfluencerTable';
import { KpiCards } from './components/KpiCards';
import { Sidebar } from './components/Sidebar';
import { createDemoCampaigns, createDemoInfluencers } from './data/demoData';
import {
  bulkImportBrowserSupabase,
  clearAllBrowserSupabase,
  compressQrImageToDataUrl,
  createCampaignBrowserSupabase,
  createInfluencerBrowserSupabase,
  deleteCampaignBrowserSupabase,
  deleteInfluencerBrowserSupabase,
  fetchBrowserSupabaseData,
  getBrowserSupabase,
  saveEditPinBrowserSupabase,
  updateCampaignStatusBrowserSupabase,
  updateInfluencerBrowserSupabase,
  uploadQrBrowserSupabase,
  uploadVideoBrowserSupabase,
  verifyEditPinBrowserSupabase,
} from './lib/supabaseClient';
import {
  COMPANIES,
  CampaignInput,
  CampaignRecord,
  CampaignStatus,
  CompanyId,
  FIELD_LIMITS,
  InfluencerInput,
  InfluencerRecord,
  InfluencerStatus,
  PaymentStatus,
  SidebarTab,
} from './types/influencer';
import { sanitizeInfluencerInput } from './utils/formatters';

const STORAGE_KEYS = {
  INFLUENCERS: 'creatorpulse_influencers_v2',
  CAMPAIGNS: 'creatorpulse_campaigns_v2',
  THEME: 'creatorpulse_theme_v1',
  SIDEBAR_OPEN: 'creatorpulse_sidebar_open_v1',
  EDIT_UNLOCKED_SESSION: 'creatorpulse_edit_unlocked_v1',
  LOCAL_EDIT_PIN: 'creatorpulse_edit_pin_v1',
  LIVE_ACCESS: 'creatorpulse_live_access_v1',
  DEMO_LOCKED: 'creatorpulse_demo_locked_v1',
  LEGACY_INFLUENCERS: 'creatorpulse_influencers_v1',
  LEGACY_CAMPAIGNS: 'creatorpulse_campaigns_v1',
  LEGACY_SEEDED: 'creatorpulse_seeded_v1',
} as const;

function getFallbackEditPin(): string {
  try {
    const localPin = localStorage.getItem(STORAGE_KEYS.LOCAL_EDIT_PIN);
    if (localPin && localPin.trim()) return localPin.trim();
  } catch {
    // Ignore storage errors
  }
  const envPin = String(import.meta.env.VITE_EDIT_PIN || '').trim();
  return envPin || '1234';
}

type ThemeMode = 'light' | 'dark';

function loadStoredTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.THEME);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function purgeLegacySampleStorage(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.LEGACY_INFLUENCERS);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_CAMPAIGNS);
    localStorage.removeItem(STORAGE_KEYS.LEGACY_SEEDED);
  } catch {
    // Ignore storage errors
  }
}

purgeLegacySampleStorage();

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function loadStoredInfluencers(): InfluencerRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.INFLUENCERS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to empty state
  }
  return [];
}

function loadStoredCampaigns(): CampaignRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CAMPAIGNS);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback to empty state
  }
  return [];
}

let serverApiUnavailable =
  typeof window !== 'undefined' &&
  /\.(netlify\.app|github\.io|pages\.dev)$/i.test(window.location.hostname) &&
  Boolean(getBrowserSupabase());

function isApiUnavailable(res: { status: number; data: unknown }): boolean {
  if (res.status === 503 || res.status === 0) return true;
  if (res.data === null || typeof res.data !== 'object') return true;
  if (res.status === 404 && !('error' in res.data)) return true;
  return false;
}

async function apiJson<T>(
  url: string,
  options?: RequestInit
): Promise<{ ok: boolean; status: number; data: T | null }> {
  if (serverApiUnavailable) {
    return { ok: false, status: 503, data: null };
  }
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
      ...options,
    });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!contentType.includes('application/json')) {
      serverApiUnavailable = true;
      return { ok: false, status: res.status, data: null };
    }
    const data = (await res.json().catch(() => null)) as T | null;
    const result = { ok: res.ok, status: res.status, data };
    if (isApiUnavailable(result)) {
      serverApiUnavailable = true;
    }
    return result;
  } catch {
    serverApiUnavailable = true;
    return { ok: false, status: 0, data: null };
  }
}

function detectDemoFromUrl(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1' || params.get('demo') === 'true') return true;
    return window.location.hash.toLowerCase() === '#demo';
  } catch {
    return false;
  }
}

function shouldStartInDemoMode(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    if (detectDemoFromUrl()) {
      localStorage.setItem(STORAGE_KEYS.DEMO_LOCKED, '1');
      return true;
    }
    if (localStorage.getItem(STORAGE_KEYS.DEMO_LOCKED) === '1') {
      return true;
    }
    return localStorage.getItem(STORAGE_KEYS.LIVE_ACCESS) !== '1';
  } catch {
    return true;
  }
}

function DashboardShell() {
  const [initialDemo] = useState<boolean>(() => shouldStartInDemoMode());
  const [isDemoMode, setIsDemoMode] = useState<boolean>(initialDemo);
  const [activeCompany, setActiveCompany] = useState<CompanyId>('ai-clap-studio');
  const [activeTab, setActiveTab] = useState<SidebarTab>('hub');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SIDEBAR_OPEN) !== '0';
    } catch {
      return true;
    }
  });
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => loadStoredTheme());

  const [influencers, setInfluencers] = useState<InfluencerRecord[]>(() =>
    initialDemo ? createDemoInfluencers() : loadStoredInfluencers()
  );
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>(() =>
    initialDemo ? createDemoCampaigns() : loadStoredCampaigns()
  );
  const [loadingData, setLoadingData] = useState<boolean>(() => !initialDemo);
  const [useRemoteDb, setUseRemoteDb] = useState(false);
  const [useBrowserSupabase, setUseBrowserSupabase] = useState(false);
  const [dbStatus, setDbStatus] = useState<DatabaseStatus>(() =>
    initialDemo ? 'local-only' : 'checking'
  );
  const [dbError, setDbError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<InfluencerRecord | null>(null);
  const [isEditUnlocked, setIsEditUnlocked] = useState<boolean>(() => {
    if (initialDemo) return false;
    try {
      return sessionStorage.getItem(STORAGE_KEYS.EDIT_UNLOCKED_SESSION) === '1';
    } catch {
      return false;
    }
  });
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinModalMode, setPinModalMode] = useState<'unlock-edit' | 'exit-demo'>('unlock-edit');
  const pendingActionRef = useRef<(() => void) | null>(null);
  const pauseSyncRef = useRef(false);
  pauseSyncRef.current = modalOpen || importModalOpen || pinModalOpen;

  // Sync light/dark theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [themeMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SIDEBAR_OPEN, desktopSidebarOpen ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }, [desktopSidebarOpen]);

  // Sync from Supabase API (or direct browser Supabase on static hosts) on mount, focus, visibility, and every 5s
  useEffect(() => {
    if (isDemoMode) {
      setLoadingData(false);
      return;
    }
    let active = true;
    let inFlight = false;
    let permissionBlocked = false;
    const browserSupabase = getBrowserSupabase();

    const syncFromRemote = async () => {
      if (!active || inFlight) return;
      inFlight = true;
      try {
        const res = await apiJson<{
          configured?: boolean;
          permissionDenied?: boolean;
          error?: string;
          influencers?: InfluencerRecord[];
          campaigns?: CampaignRecord[];
        }>('/api/data', { cache: 'no-store' });
        if (!active) return;

        if (res.ok && res.data && res.data.configured) {
          permissionBlocked = false;
          setUseRemoteDb(true);
          setUseBrowserSupabase(false);
          setDbStatus('supabase-server');
          setDbError(null);
          setInfluencers(Array.isArray(res.data.influencers) ? res.data.influencers : []);
          setCampaigns(Array.isArray(res.data.campaigns) ? res.data.campaigns : []);
        } else if (res.status === 403 && res.data?.permissionDenied) {
          permissionBlocked = true;
          setUseRemoteDb(false);
          setUseBrowserSupabase(false);
          setDbStatus('error');
          setDbError(res.data.error || 'Supabase table permission required (42501). Run supabase/schema.sql.');
        } else if (!isApiUnavailable(res) && !res.ok) {
          permissionBlocked = false;
          setUseRemoteDb(false);
          setUseBrowserSupabase(false);
          setDbStatus('error');
          setDbError(res.data?.error || `Database error (HTTP ${res.status}).`);
        } else if (isApiUnavailable(res) && browserSupabase) {
          setUseRemoteDb(false);
          try {
            const direct = await fetchBrowserSupabaseData(browserSupabase);
            if (!active) return;
            permissionBlocked = false;
            setUseBrowserSupabase(true);
            setDbStatus('supabase-browser');
            setDbError(null);
            setInfluencers(direct.influencers);
            setCampaigns(direct.campaigns);
          } catch (err) {
            if (!active) return;
            setUseBrowserSupabase(false);
            setDbStatus('error');
            setDbError(
              err instanceof Error ? err.message : 'Unable to connect to Supabase database.'
            );
          }
        } else {
          permissionBlocked = false;
          setUseRemoteDb(false);
          setUseBrowserSupabase(false);
          setDbStatus('local-only');
          setDbError(null);
        }
      } finally {
        inFlight = false;
        if (active) setLoadingData(false);
      }
    };

    syncFromRemote();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && !pauseSyncRef.current) {
        permissionBlocked = false;
        syncFromRemote();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible' && !permissionBlocked && !pauseSyncRef.current) {
        syncFromRemote();
      }
    }, 5000);

    return () => {
      active = false;
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [isDemoMode]);

  // Persist local backup cache (never overwrite live cache while in Demo Mode)
  useEffect(() => {
    if (isDemoMode) return;
    try {
      localStorage.setItem(STORAGE_KEYS.INFLUENCERS, JSON.stringify(influencers));
    } catch {
      // Ignore storage quota errors
    }
  }, [influencers, isDemoMode]);

  useEffect(() => {
    if (isDemoMode) return;
    try {
      localStorage.setItem(STORAGE_KEYS.CAMPAIGNS, JSON.stringify(campaigns));
    } catch {
      // Ignore storage quota errors
    }
  }, [campaigns, isDemoMode]);

  // Cross-tab live sync via storage event when using local fallback
  useEffect(() => {
    if (isDemoMode || useRemoteDb || useBrowserSupabase) return;
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.INFLUENCERS && e.newValue) {
        try {
          setInfluencers(JSON.parse(e.newValue));
        } catch {
          // Ignore malformed storage payload
        }
      }
      if (e.key === STORAGE_KEYS.CAMPAIGNS && e.newValue) {
        try {
          setCampaigns(JSON.parse(e.newValue));
        } catch {
          // Ignore malformed storage payload
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [useRemoteDb, useBrowserSupabase]);

  const companyInfluencers = useMemo(
    () => influencers.filter((i) => i.companyId === activeCompany),
    [influencers, activeCompany]
  );

  const companyCampaigns = useMemo(
    () => campaigns.filter((c) => c.companyId === activeCompany),
    [campaigns, activeCompany]
  );

  const availableCampaignTitles = useMemo(
    () => companyCampaigns.map((c) => c.title),
    [companyCampaigns]
  );

  const handleEnterDemoMode = () => {
    try {
      localStorage.setItem(STORAGE_KEYS.DEMO_LOCKED, '1');
    } catch {
      // Ignore storage errors
    }
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('demo', 'true');
        window.history.replaceState({}, '', url.toString());
      } catch {
        // Ignore history errors
      }
    }
    setModalOpen(false);
    setImportModalOpen(false);
    setEditingRecord(null);
    setIsDemoMode(true);
    setUseRemoteDb(false);
    setUseBrowserSupabase(false);
    setDbStatus('local-only');
    setDbError(null);
    setLoadingData(false);
    setInfluencers(createDemoInfluencers());
    setCampaigns(createDemoCampaigns());
    setIsEditUnlocked(false);
    setActiveTab('hub');
  };

  const performExitDemoMode = () => {
    try {
      localStorage.setItem(STORAGE_KEYS.LIVE_ACCESS, '1');
      localStorage.removeItem(STORAGE_KEYS.DEMO_LOCKED);
    } catch {
      // Ignore storage errors
    }
    if (typeof window !== 'undefined') {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('demo');
        if (url.hash.toLowerCase() === '#demo') url.hash = '';
        window.history.replaceState({}, '', url.toString());
      } catch {
        // Ignore history errors
      }
    }
    setModalOpen(false);
    setImportModalOpen(false);
    setEditingRecord(null);
    setIsDemoMode(false);
    setLoadingData(true);
    setDbStatus('checking');
    setDbError(null);
    setInfluencers(loadStoredInfluencers());
    setCampaigns(loadStoredCampaigns());
    try {
      setIsEditUnlocked(sessionStorage.getItem(STORAGE_KEYS.EDIT_UNLOCKED_SESSION) === '1');
    } catch {
      setIsEditUnlocked(false);
    }
    setActiveTab('hub');
  };

  const handleRequestExitDemoMode = () => {
    setPinModalMode('exit-demo');
    pendingActionRef.current = performExitDemoMode;
    setPinModalOpen(true);
  };

  const handleResetDemoData = () => {
    if (!isDemoMode) return;
    setInfluencers(createDemoInfluencers());
    setCampaigns(createDemoCampaigns());
  };

  const handleSaveInfluencer = async (input: InfluencerInput, existingId?: string) => {
    const clean = sanitizeInfluencerInput(input);
    const now = Date.now();

    if (isDemoMode) {
      if (existingId) {
        setInfluencers((prev) =>
          prev.map((item) => (item.id === existingId ? { ...item, ...clean, updatedAt: now } : item))
        );
      } else {
        setInfluencers((prev) => [
          { id: createId('demo_inf'), ...clean, createdAt: now, updatedAt: now },
          ...prev,
        ]);
      }
      return;
    }

    const browserSupabase = getBrowserSupabase();

    if (existingId) {
      const res = await apiJson<InfluencerRecord & { error?: string }>(
        `/api/influencers/${encodeURIComponent(existingId)}`,
        { method: 'PATCH', body: JSON.stringify(clean) }
      );
      if (res.ok && res.data) {
        setUseRemoteDb(true);
        setDbStatus('supabase-server');
        setDbError(null);
        const saved = res.data;
        setInfluencers((prev) => prev.map((item) => (item.id === existingId ? saved : item)));
        return;
      }
      if (!isApiUnavailable(res)) {
        const msg = res.data?.error || 'Unable to update influencer in database.';
        setDbStatus('error');
        setDbError(msg);
        throw new Error(msg);
      }

      if (browserSupabase) {
        try {
          const saved = await updateInfluencerBrowserSupabase(browserSupabase, existingId, clean);
          setUseBrowserSupabase(true);
          setDbStatus('supabase-browser');
          setDbError(null);
          setInfluencers((prev) => prev.map((item) => (item.id === existingId ? saved : item)));
          return;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to update influencer in Supabase.';
          setDbStatus('error');
          setDbError(msg);
          throw err;
        }
      }

      setInfluencers((prev) =>
        prev.map((item) =>
          item.id === existingId
            ? {
                ...item,
                ...clean,
                updatedAt: now,
              }
            : item
        )
      );
    } else {
      const res = await apiJson<InfluencerRecord & { error?: string }>('/api/influencers', {
        method: 'POST',
        body: JSON.stringify(clean),
      });
      if (res.ok && res.data) {
        setUseRemoteDb(true);
        setDbStatus('supabase-server');
        setDbError(null);
        const created = res.data;
        setInfluencers((prev) => [created, ...prev]);
        return;
      }
      if (!isApiUnavailable(res)) {
        const msg = res.data?.error || 'Unable to save influencer to database.';
        setDbStatus('error');
        setDbError(msg);
        throw new Error(msg);
      }

      if (browserSupabase) {
        try {
          const created = await createInfluencerBrowserSupabase(browserSupabase, clean);
          setUseBrowserSupabase(true);
          setDbStatus('supabase-browser');
          setDbError(null);
          setInfluencers((prev) => [created, ...prev]);
          return;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Unable to save influencer to Supabase.';
          setDbStatus('error');
          setDbError(msg);
          throw err;
        }
      }

      const created: InfluencerRecord = {
        id: createId('inf'),
        ...clean,
        createdAt: now,
        updatedAt: now,
      };
      setInfluencers((prev) => [created, ...prev]);
    }
  };

  const handleBulkImportInfluencers = async (records: InfluencerInput[]) => {
    const sanitized = records.map(sanitizeInfluencerInput);

    if (isDemoMode) {
      const baseNow = Date.now();
      const demoCreated: InfluencerRecord[] = sanitized.map((clean, idx) => ({
        id: createId('demo_inf'),
        ...clean,
        createdAt: baseNow + (sanitized.length - idx),
        updatedAt: baseNow,
      }));
      setInfluencers((prev) => [...demoCreated, ...prev]);
      return;
    }

    const imported: InfluencerRecord[] = [];
    const chunkSize = 150;
    const browserSupabase = getBrowserSupabase();

    for (let i = 0; i < sanitized.length; i += chunkSize) {
      const chunk = sanitized.slice(i, i + chunkSize);
      const res = await apiJson<{ records?: InfluencerRecord[]; error?: string }>(
        '/api/influencers/import',
        {
          method: 'POST',
          body: JSON.stringify({ records: chunk }),
        }
      );

      if (res.ok && res.data?.records) {
        setUseRemoteDb(true);
        setDbStatus('supabase-server');
        setDbError(null);
        imported.push(...res.data.records);
        continue;
      }

      if (isApiUnavailable(res)) {
        if (browserSupabase) {
          try {
            const directImported = await bulkImportBrowserSupabase(browserSupabase, sanitized);
            setUseBrowserSupabase(true);
            setDbStatus('supabase-browser');
            setDbError(null);
            setInfluencers((prev) => [...directImported, ...prev]);
            return;
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unable to import CSV rows to Supabase.';
            setDbStatus('error');
            setDbError(msg);
            throw err;
          }
        }

        const baseNow = Date.now();
        const localCreated: InfluencerRecord[] = sanitized.map((clean, idx) => ({
          id: createId('inf'),
          ...clean,
          createdAt: baseNow + (sanitized.length - idx),
          updatedAt: baseNow,
        }));
        setInfluencers((prev) => [...localCreated, ...prev]);
        return;
      }

      const msg = res.data?.error || `Import failed (HTTP ${res.status}). Please try again.`;
      setDbStatus('error');
      setDbError(msg);
      throw new Error(msg);
    }

    if (imported.length > 0) {
      setInfluencers((prev) => [...imported, ...prev]);
    }
  };

  const handleDeleteInfluencer = async (record: InfluencerRecord) => {
    if (isDemoMode) {
      setInfluencers((prev) => prev.filter((item) => item.id !== record.id));
      return;
    }
    const browserSupabase = getBrowserSupabase();
    const res = await apiJson<{ deleted?: boolean; error?: string }>(
      `/api/influencers/${encodeURIComponent(record.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setUseRemoteDb(true);
      setDbStatus('supabase-server');
      setDbError(null);
      setInfluencers((prev) => prev.filter((item) => item.id !== record.id));
      return;
    }
    if (!isApiUnavailable(res)) {
      setDbStatus('error');
      setDbError(res.data?.error || 'Unable to delete influencer from database.');
      return;
    }

    if (browserSupabase) {
      try {
        await deleteInfluencerBrowserSupabase(browserSupabase, record.id);
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
      } catch (err) {
        setDbStatus('error');
        setDbError(err instanceof Error ? err.message : 'Unable to delete influencer from Supabase.');
        return;
      }
    }

    setInfluencers((prev) => prev.filter((item) => item.id !== record.id));
  };

  const handleQuickStatus = async (record: InfluencerRecord, status: InfluencerStatus) => {
    if (isDemoMode) {
      const now = Date.now();
      setInfluencers((prev) =>
        prev.map((item) => (item.id === record.id ? { ...item, status, updatedAt: now } : item))
      );
      return;
    }
    const browserSupabase = getBrowserSupabase();
    const res = await apiJson<InfluencerRecord & { error?: string }>(
      `/api/influencers/${encodeURIComponent(record.id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    );
    if (res.ok && res.data) {
      setUseRemoteDb(true);
      setDbStatus('supabase-server');
      setDbError(null);
      const updated = res.data;
      setInfluencers((prev) => prev.map((item) => (item.id === record.id ? updated : item)));
      return;
    }
    if (!isApiUnavailable(res)) {
      setDbStatus('error');
      setDbError(res.data?.error || 'Unable to update status in database.');
      return;
    }

    if (browserSupabase) {
      try {
        const updated = await updateInfluencerBrowserSupabase(browserSupabase, record.id, { status });
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
        setInfluencers((prev) => prev.map((item) => (item.id === record.id ? updated : item)));
        return;
      } catch (err) {
        setDbStatus('error');
        setDbError(err instanceof Error ? err.message : 'Unable to update status in Supabase.');
        return;
      }
    }

    const now = Date.now();
    setInfluencers((prev) =>
      prev.map((item) =>
        item.id === record.id ? { ...item, status, updatedAt: now } : item
      )
    );
  };

  const handleUpdatePayment = async (record: InfluencerRecord, paymentStatus: PaymentStatus) => {
    if (isDemoMode) {
      const now = Date.now();
      setInfluencers((prev) =>
        prev.map((item) =>
          item.id === record.id ? { ...item, paymentStatus, updatedAt: now } : item
        )
      );
      return;
    }
    const browserSupabase = getBrowserSupabase();
    const res = await apiJson<InfluencerRecord & { error?: string }>(
      `/api/influencers/${encodeURIComponent(record.id)}`,
      { method: 'PATCH', body: JSON.stringify({ paymentStatus }) }
    );
    if (res.ok && res.data) {
      setUseRemoteDb(true);
      setDbStatus('supabase-server');
      setDbError(null);
      const updated = res.data;
      setInfluencers((prev) => prev.map((item) => (item.id === record.id ? updated : item)));
      return;
    }
    if (!isApiUnavailable(res)) {
      setDbStatus('error');
      setDbError(res.data?.error || 'Unable to update payment status in database.');
      return;
    }

    if (browserSupabase) {
      try {
        const updated = await updateInfluencerBrowserSupabase(browserSupabase, record.id, { paymentStatus });
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
        setInfluencers((prev) => prev.map((item) => (item.id === record.id ? updated : item)));
        return;
      } catch (err) {
        setDbStatus('error');
        setDbError(err instanceof Error ? err.message : 'Unable to update payment in Supabase.');
        return;
      }
    }

    const now = Date.now();
    setInfluencers((prev) =>
      prev.map((item) =>
        item.id === record.id ? { ...item, paymentStatus, updatedAt: now } : item
      )
    );
  };

  const handleCreateCampaign = async (input: CampaignInput) => {
    const browserSupabase = getBrowserSupabase();
    const cleanInput: CampaignInput = {
      companyId: input.companyId,
      title: input.title.trim().slice(0, FIELD_LIMITS.CAMPAIGN_TITLE_MAX),
      budget: Math.max(0, Math.min(FIELD_LIMITS.BUDGET_MAX, Number(input.budget) || 0)),
      targetReels: Math.max(
        0,
        Math.min(FIELD_LIMITS.TARGET_REELS_MAX, Math.round(input.targetReels) || 0)
      ),
      status: input.status,
      startDate: input.startDate.slice(0, FIELD_LIMITS.DATE_MAX),
    };

    if (isDemoMode) {
      const now = Date.now();
      setCampaigns((prev) => [
        { id: createId('demo_camp'), ...cleanInput, createdAt: now, updatedAt: now },
        ...prev,
      ]);
      return;
    }

    const res = await apiJson<CampaignRecord & { error?: string }>('/api/campaigns', {
      method: 'POST',
      body: JSON.stringify(cleanInput),
    });
    if (res.ok && res.data) {
      setUseRemoteDb(true);
      setDbStatus('supabase-server');
      setDbError(null);
      setCampaigns((prev) => [res.data!, ...prev]);
      return;
    }
    if (!isApiUnavailable(res)) {
      setDbStatus('error');
      setDbError(res.data?.error || 'Unable to create campaign in database.');
      return;
    }

    if (browserSupabase) {
      try {
        const created = await createCampaignBrowserSupabase(browserSupabase, cleanInput);
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
        setCampaigns((prev) => [created, ...prev]);
        return;
      } catch (err) {
        setDbStatus('error');
        setDbError(err instanceof Error ? err.message : 'Unable to create campaign in Supabase.');
        return;
      }
    }

    const now = Date.now();
    const newCampaign: CampaignRecord = {
      id: createId('camp'),
      ...cleanInput,
      createdAt: now,
      updatedAt: now,
    };
    setCampaigns((prev) => [newCampaign, ...prev]);
  };

  const handleDeleteCampaign = async (campaign: CampaignRecord) => {
    if (isDemoMode) {
      setCampaigns((prev) => prev.filter((item) => item.id !== campaign.id));
      return;
    }
    const browserSupabase = getBrowserSupabase();
    const res = await apiJson<{ deleted?: boolean; error?: string }>(
      `/api/campaigns/${encodeURIComponent(campaign.id)}`,
      { method: 'DELETE' }
    );
    if (res.ok) {
      setUseRemoteDb(true);
      setDbStatus('supabase-server');
      setDbError(null);
      setCampaigns((prev) => prev.filter((item) => item.id !== campaign.id));
      return;
    }
    if (!isApiUnavailable(res)) {
      setDbStatus('error');
      setDbError(res.data?.error || 'Unable to delete campaign from database.');
      return;
    }

    if (browserSupabase) {
      try {
        await deleteCampaignBrowserSupabase(browserSupabase, campaign.id);
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
      } catch (err) {
        setDbStatus('error');
        setDbError(err instanceof Error ? err.message : 'Unable to delete campaign from Supabase.');
        return;
      }
    }

    setCampaigns((prev) => prev.filter((item) => item.id !== campaign.id));
  };

  const handleUpdateCampaignStatus = async (
    campaign: CampaignRecord,
    status: CampaignStatus
  ) => {
    if (isDemoMode) {
      const now = Date.now();
      setCampaigns((prev) =>
        prev.map((item) => (item.id === campaign.id ? { ...item, status, updatedAt: now } : item))
      );
      return;
    }
    const browserSupabase = getBrowserSupabase();
    const res = await apiJson<CampaignRecord & { error?: string }>(
      `/api/campaigns/${encodeURIComponent(campaign.id)}`,
      { method: 'PATCH', body: JSON.stringify({ status }) }
    );
    if (res.ok && res.data) {
      setUseRemoteDb(true);
      setDbStatus('supabase-server');
      setDbError(null);
      const updated = res.data;
      setCampaigns((prev) => prev.map((item) => (item.id === campaign.id ? updated : item)));
      return;
    }
    if (!isApiUnavailable(res)) {
      setDbStatus('error');
      setDbError(res.data?.error || 'Unable to update campaign in database.');
      return;
    }

    if (browserSupabase) {
      try {
        const updated = await updateCampaignStatusBrowserSupabase(browserSupabase, campaign.id, status);
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
        setCampaigns((prev) => prev.map((item) => (item.id === campaign.id ? updated : item)));
        return;
      } catch (err) {
        setDbStatus('error');
        setDbError(err instanceof Error ? err.message : 'Unable to update campaign in Supabase.');
        return;
      }
    }

    const now = Date.now();
    setCampaigns((prev) =>
      prev.map((item) =>
        item.id === campaign.id ? { ...item, status, updatedAt: now } : item
      )
    );
  };

  const handleClearAllData = async () => {
    if (isDemoMode) {
      setInfluencers([]);
      setCampaigns([]);
      return;
    }
    const browserSupabase = getBrowserSupabase();
    const res = await apiJson<{ error?: string }>('/api/reset', { method: 'DELETE' });
    if (isApiUnavailable(res) && browserSupabase) {
      try {
        await clearAllBrowserSupabase(browserSupabase);
        setDbStatus('supabase-browser');
        setDbError(null);
      } catch (err) {
        setDbStatus('error');
        setDbError(err instanceof Error ? err.message : 'Unable to erase database records.');
        return;
      }
    } else if (!isApiUnavailable(res) && !res.ok) {
      setDbStatus('error');
      setDbError(res.data?.error || 'Unable to erase database records.');
      return;
    }
    setInfluencers([]);
    setCampaigns([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.INFLUENCERS);
      localStorage.removeItem(STORAGE_KEYS.CAMPAIGNS);
      purgeLegacySampleStorage();
    } catch {
      // Ignore storage errors
    }
  };

  const handleUploadVideoFile = async (
    file: File,
    companyId: CompanyId,
    recordId?: string
  ): Promise<string> => {
    if (file.size > 50 * 1024 * 1024) {
      throw new Error('Video file must be 50 MB or smaller.');
    }

    if (isDemoMode) {
      const demoUrl = URL.createObjectURL(file);
      if (recordId) {
        const now = Date.now();
        setInfluencers((prev) =>
          prev.map((item) =>
            item.id === recordId ? { ...item, videoDownloadUrl: demoUrl, updatedAt: now } : item
          )
        );
      }
      return demoUrl;
    }

    const browserSupabase = getBrowserSupabase();
    let uploadedUrl = '';

    // Try Express server upload first if server DB is active (or not yet known to be static)
    if (!useBrowserSupabase && !serverApiUnavailable) {
      try {
        const params = new URLSearchParams({
          companyId,
          fileName: file.name,
        });
        if (recordId) params.set('recordId', recordId);

        const res = await fetch(`/api/videos/upload?${params.toString()}`, {
          method: 'POST',
          headers: {
            'Content-Type': file.type || 'video/mp4',
          },
          body: file,
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('application/json')) {
          const payload = (await res.json().catch(() => null)) as {
            url?: string;
            error?: string;
          } | null;

          if (res.ok && payload?.url) {
            uploadedUrl = payload.url;
          } else if (res.status === 503 || res.status === 404) {
            serverApiUnavailable = true;
          } else {
            throw new Error(payload?.error || 'Unable to upload video to Supabase Storage.');
          }
        } else {
          serverApiUnavailable = true;
        }
      } catch (err) {
        if (err instanceof Error && !/Failed to fetch|NetworkError/i.test(err.message)) {
          throw err;
        }
        serverApiUnavailable = true;
      }
    }

    if (!uploadedUrl) {
      if (!browserSupabase) {
        throw new Error(
          'Connect Supabase (and run supabase/schema.sql) to upload and share videos across desktops.'
        );
      }
      const result = await uploadVideoBrowserSupabase(browserSupabase, file, companyId, recordId);
      uploadedUrl = result.url;
      setUseBrowserSupabase(true);
      setDbStatus('supabase-browser');
      setDbError(null);
    }

    if (recordId) {
      const res = await apiJson<InfluencerRecord & { error?: string }>(
        `/api/influencers/${encodeURIComponent(recordId)}`,
        { method: 'PATCH', body: JSON.stringify({ videoDownloadUrl: uploadedUrl }) }
      );
      if (res.ok && res.data) {
        setUseRemoteDb(true);
        setDbStatus('supabase-server');
        setDbError(null);
        const saved = res.data;
        setInfluencers((prev) => prev.map((item) => (item.id === recordId ? saved : item)));
        return uploadedUrl;
      }
      if (!isApiUnavailable(res)) {
        throw new Error(res.data?.error || 'Video uploaded, but failed to link to record.');
      }

      if (browserSupabase) {
        const saved = await updateInfluencerBrowserSupabase(browserSupabase, recordId, {
          videoDownloadUrl: uploadedUrl,
        });
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
        setInfluencers((prev) => prev.map((item) => (item.id === recordId ? saved : item)));
      }
    }

    return uploadedUrl;
  };

  const handleUpdatePaymentDetails = async (
    record: InfluencerRecord,
    patch: { invoice?: string; qrCodeUrl?: string }
  ) => {
    const cleanPatch: Partial<InfluencerInput> = {};
    if (patch.invoice !== undefined) {
      cleanPatch.invoice = patch.invoice.trim().slice(0, 120);
    }
    if (patch.qrCodeUrl !== undefined) {
      cleanPatch.qrCodeUrl = patch.qrCodeUrl.trim();
    }

    if (isDemoMode) {
      const now = Date.now();
      setInfluencers((prev) =>
        prev.map((item) =>
          item.id === record.id ? { ...item, ...cleanPatch, updatedAt: now } : item
        )
      );
      return;
    }

    const browserSupabase = getBrowserSupabase();
    const res = await apiJson<InfluencerRecord & { error?: string }>(
      `/api/influencers/${encodeURIComponent(record.id)}`,
      { method: 'PATCH', body: JSON.stringify(cleanPatch) }
    );
    if (res.ok && res.data) {
      setUseRemoteDb(true);
      setDbStatus('supabase-server');
      setDbError(null);
      const updated = res.data;
      setInfluencers((prev) => prev.map((item) => (item.id === record.id ? updated : item)));
      return;
    }
    if (!isApiUnavailable(res)) {
      const msg = res.data?.error || 'Unable to update payment details in database.';
      setDbStatus('error');
      setDbError(msg);
      throw new Error(msg);
    }

    if (browserSupabase) {
      try {
        const updated = await updateInfluencerBrowserSupabase(
          browserSupabase,
          record.id,
          cleanPatch
        );
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
        setInfluencers((prev) => prev.map((item) => (item.id === record.id ? updated : item)));
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to update payment details in Supabase.';
        setDbStatus('error');
        setDbError(msg);
        throw err;
      }
    }

    const now = Date.now();
    setInfluencers((prev) =>
      prev.map((item) =>
        item.id === record.id ? { ...item, ...cleanPatch, updatedAt: now } : item
      )
    );
  };

  const handleUploadQrFile = async (
    file: File,
    companyId: CompanyId,
    recordId?: string
  ): Promise<string> => {
    if (file.size > 10 * 1024 * 1024) {
      throw new Error('QR code image must be 10 MB or smaller.');
    }

    if (isDemoMode) {
      const demoQrUrl = await compressQrImageToDataUrl(file);
      if (recordId) {
        const now = Date.now();
        setInfluencers((prev) =>
          prev.map((item) =>
            item.id === recordId ? { ...item, qrCodeUrl: demoQrUrl, updatedAt: now } : item
          )
        );
      }
      return demoQrUrl;
    }

    const browserSupabase = getBrowserSupabase();
    let uploadedUrl = '';

    if (!useBrowserSupabase && !serverApiUnavailable) {
      try {
        const params = new URLSearchParams({
          companyId,
          fileName: file.name,
        });
        if (recordId) params.set('recordId', recordId);

        const res = await fetch(`/api/qr/upload?${params.toString()}`, {
          method: 'POST',
          headers: {
            'Content-Type': file.type || 'image/png',
          },
          body: file,
        });

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (contentType.includes('application/json')) {
          const payload = (await res.json().catch(() => null)) as {
            url?: string;
            error?: string;
          } | null;

          if (res.ok && payload?.url) {
            uploadedUrl = payload.url;
          } else if (res.status === 503 || res.status === 404) {
            serverApiUnavailable = true;
          } else {
            throw new Error(payload?.error || 'Unable to upload QR code image.');
          }
        } else {
          serverApiUnavailable = true;
        }
      } catch (err) {
        if (err instanceof Error && !/Failed to fetch|NetworkError/i.test(err.message)) {
          throw err;
        }
        serverApiUnavailable = true;
      }
    }

    if (!uploadedUrl) {
      if (browserSupabase) {
        const result = await uploadQrBrowserSupabase(browserSupabase, file, companyId, recordId);
        uploadedUrl = result.url;
        setUseBrowserSupabase(true);
        setDbStatus('supabase-browser');
        setDbError(null);
      } else {
        uploadedUrl = await compressQrImageToDataUrl(file);
      }
    }

    if (recordId) {
      const existing = influencers.find((item) => item.id === recordId);
      if (existing) {
        await handleUpdatePaymentDetails(existing, { qrCodeUrl: uploadedUrl });
      }
    }

    return uploadedUrl;
  };

  const requireEditUnlock = (action: () => void) => {
    if (isEditUnlocked) {
      action();
      return;
    }
    setPinModalMode('unlock-edit');
    pendingActionRef.current = action;
    setPinModalOpen(true);
  };

  const handleLockEditMode = () => {
    setIsEditUnlocked(false);
    setModalOpen(false);
    setImportModalOpen(false);
    setEditingRecord(null);
    pendingActionRef.current = null;
    try {
      sessionStorage.removeItem(STORAGE_KEYS.EDIT_UNLOCKED_SESSION);
    } catch {
      // Ignore storage errors
    }
  };

  const handleVerifyPin = async (submittedPin: string): Promise<boolean> => {
    const clean = submittedPin.trim();
    if (isDemoMode && pinModalMode === 'unlock-edit') {
      if (clean === '1234') {
        setIsEditUnlocked(true);
        setPinModalOpen(false);
        const nextAction = pendingActionRef.current;
        pendingActionRef.current = null;
        nextAction?.();
        return true;
      }
      return false;
    }
    const browserSupabase = getBrowserSupabase();
    let valid = false;

    if (!useBrowserSupabase) {
      const res = await apiJson<{ valid?: boolean }>('/api/settings/pin/verify', {
        method: 'POST',
        body: JSON.stringify({ pin: clean }),
      });
      if (res.ok && res.data) {
        valid = Boolean(res.data.valid);
      } else if (!isApiUnavailable(res)) {
        valid = false;
      } else if (browserSupabase) {
        valid = await verifyEditPinBrowserSupabase(
          browserSupabase,
          clean,
          getFallbackEditPin()
        );
      } else {
        valid = clean === getFallbackEditPin();
      }
    } else if (browserSupabase) {
      valid = await verifyEditPinBrowserSupabase(
        browserSupabase,
        clean,
        getFallbackEditPin()
      );
    } else {
      valid = clean === getFallbackEditPin();
    }

    if (valid) {
      const isExitingDemo = pinModalMode === 'exit-demo';
      if (!isExitingDemo) {
        setIsEditUnlocked(true);
        try {
          sessionStorage.setItem(STORAGE_KEYS.EDIT_UNLOCKED_SESSION, '1');
        } catch {
          // Ignore storage errors
        }
      }
      setPinModalOpen(false);
      setPinModalMode('unlock-edit');
      const nextAction = pendingActionRef.current;
      pendingActionRef.current = null;
      nextAction?.();
      return true;
    }

    return false;
  };

  const handleChangeEditPin = async (
    currentPin: string,
    newPin: string
  ): Promise<{ synced: boolean }> => {
    if (isDemoMode) {
      if (currentPin.trim() !== '1234') {
        throw new Error('In Demo Mode, current PIN is 1234.');
      }
      return { synced: false };
    }
    const cleanNew = newPin.trim();
    const browserSupabase = getBrowserSupabase();

    if (!useBrowserSupabase) {
      const res = await apiJson<{ updated?: boolean; error?: string }>('/api/settings/pin', {
        method: 'POST',
        body: JSON.stringify({ currentPin: currentPin.trim(), newPin: cleanNew }),
      });
      if (res.ok && res.data?.updated) {
        try {
          localStorage.setItem(STORAGE_KEYS.LOCAL_EDIT_PIN, cleanNew);
        } catch {
          // Ignore storage errors
        }
        return { synced: true };
      }
      if (!isApiUnavailable(res)) {
        throw new Error(res.data?.error || 'Unable to update edit PIN.');
      }
    }

    if (browserSupabase) {
      const result = await saveEditPinBrowserSupabase(
        browserSupabase,
        currentPin.trim(),
        cleanNew,
        getFallbackEditPin()
      );
      try {
        localStorage.setItem(STORAGE_KEYS.LOCAL_EDIT_PIN, cleanNew);
      } catch {
        // Ignore storage errors
      }
      return result;
    }

    if (currentPin.trim() !== getFallbackEditPin()) {
      throw new Error('Current PIN is incorrect.');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.LOCAL_EDIT_PIN, cleanNew);
    } catch {
      // Ignore storage errors
    }
    return { synced: false };
  };

  const brand = COMPANIES[activeCompany];

  return (
    <div className={`min-h-screen flex transition-colors duration-200 ${brand.pageBgClass}`}>
      <Sidebar
        activeCompany={activeCompany}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenHireModal={() =>
          requireEditUnlock(() => {
            setEditingRecord(null);
            setModalOpen(true);
          })
        }
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        desktopOpen={desktopSidebarOpen}
        onCloseDesktop={() => setDesktopSidebarOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header with Active Company Accent Stripe */}
        <header
          className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800 transition-colors duration-200"
        >
          <div
            className="h-1 w-full transition-colors duration-200"
            style={{ backgroundColor: brand.accentHex }}
          />
          <div className="px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex flex-wrap xl:flex-nowrap items-center justify-between gap-2.5 xl:gap-4">
            <div className={`flex items-center gap-2.5 min-w-0 order-1 ${desktopSidebarOpen ? 'xl:hidden' : ''}`}>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open menu"
                className="p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 lg:hidden cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              {!desktopSidebarOpen && (
                <button
                  type="button"
                  onClick={() => setDesktopSidebarOpen(true)}
                  title="Open sidebar"
                  aria-label="Open sidebar"
                  className="hidden lg:inline-flex p-2 -ml-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer transition-colors"
                >
                  <PanelLeftOpen className="w-4 h-4" />
                </button>
              )}
              <div className="flex items-center gap-2 min-w-0 xl:hidden">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 hidden lg:inline-block"
                  style={{ backgroundColor: brand.accentHex }}
                  aria-hidden="true"
                />
                <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {brand.name}
                </span>
              </div>
            </div>

            <div className="w-full xl:w-auto order-3 xl:order-2 min-w-0">
              {/* 3-Company Switcher Toggle */}
              <CompanySwitcher
                activeCompany={activeCompany}
                onChangeCompany={(id) => setActiveCompany(id)}
              />
            </div>

            <div className="flex items-center gap-2 shrink-0 order-2 xl:order-3 ml-auto xl:ml-0">
              <button
                type="button"
                onClick={() => {
                  if (isEditUnlocked) {
                    handleLockEditMode();
                  } else {
                    requireEditUnlock(() => {});
                  }
                }}
                title={
                  isEditUnlocked
                    ? 'Edit mode unlocked — click to lock to View-Only'
                    : 'View-Only mode — click to enter Edit PIN'
                }
                aria-label={isEditUnlocked ? 'Lock to View-Only mode' : 'Unlock edit mode with PIN'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap ${
                  isEditUnlocked
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {isEditUnlocked ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">Edit Mode</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">View Only</span>
                  </>
                )}
              </button>

              {!isDemoMode && (
                <button
                  type="button"
                  onClick={() => setActiveTab((prev) => (prev === 'settings' ? 'hub' : 'settings'))}
                  aria-label="Settings"
                  title="Settings"
                  aria-pressed={activeTab === 'settings'}
                  className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                    activeTab === 'settings'
                      ? `${brand.subtleBgClass} ${brand.subtleTextClass} border-transparent`
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'))}
                aria-label={themeMode === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                title={themeMode === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
              >
                {themeMode === 'light' ? (
                  <Moon className="w-4 h-4" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-400" />
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  requireEditUnlock(() => {
                    setEditingRecord(null);
                    setModalOpen(true);
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${brand.activeButtonClass}`}
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Hire Influencer</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
          {isDemoMode && (
            <div className="bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <p className="text-xs font-medium text-amber-900 dark:text-amber-200">
                  <span className="font-bold">Interactive Demo Dashboard:</span>{' '}
                  {isEditUnlocked ? (
                    <>
                      Edit Mode is unlocked (sample data only) — test creating, editing, importing CSV, and payments freely without touching live records.
                    </>
                  ) : (
                    <>
                      Demo is in View-Only mode. To edit or add data, open{' '}
                      <span className="font-semibold">Edit Mode</span> via the top{' '}
                      <span className="font-semibold">View Only</span> button using Demo PIN{' '}
                      <span className="font-mono-tabular font-bold">1234</span>.
                    </>
                  )}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!isEditUnlocked && (
                  <button
                    type="button"
                    onClick={() => requireEditUnlock(() => {})}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg cursor-pointer transition-colors ${brand.activeButtonClass}`}
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    <span>Unlock Edit Mode</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResetDemoData}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg hover:bg-amber-100/70 dark:hover:bg-amber-900/40 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Demo</span>
                </button>
                <button
                  type="button"
                  onClick={handleRequestExitDemoMode}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg cursor-pointer transition-colors"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Exit Demo</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'hub' && (
            <div className="space-y-6">
              <div className={`border rounded-xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors duration-200 ${brand.bannerClass}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: brand.accentHex }}
                      aria-hidden="true"
                    />
                    <span className={`text-xs font-semibold tracking-wide uppercase ${brand.subtleTextClass}`}>
                      {brand.tagline}
                    </span>
                  </div>
                  <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight text-balance">
                    {brand.name} — Influencer Management Dashboard
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    Live record of hired influencers, deliverables, reel links, and video downloads for {brand.name}.
                  </p>
                </div>
              </div>

              <KpiCards
                activeCompany={activeCompany}
                influencers={companyInfluencers}
                campaigns={companyCampaigns}
              />

              <InfluencerTable
                activeCompany={activeCompany}
                records={companyInfluencers}
                loading={loadingData}
                isEditUnlocked={isEditUnlocked}
                onRequireUnlock={requireEditUnlock}
                onEdit={(record) => {
                  setEditingRecord(record);
                  setModalOpen(true);
                }}
                onQuickStatus={handleQuickStatus}
                onUploadVideo={(file, record) =>
                  handleUploadVideoFile(file, record.companyId, record.id)
                }
                onOpenHireModal={() => {
                  setEditingRecord(null);
                  setModalOpen(true);
                }}
                onOpenImportModal={() => setImportModalOpen(true)}
              />
            </div>
          )}

          {activeTab === 'campaigns' && (
            <CampaignsView
              activeCompany={activeCompany}
              campaigns={companyCampaigns}
              influencers={companyInfluencers}
              isEditUnlocked={isEditUnlocked}
              onRequireUnlock={requireEditUnlock}
              onCreateCampaign={handleCreateCampaign}
              onDeleteCampaign={handleDeleteCampaign}
              onUpdateCampaignStatus={handleUpdateCampaignStatus}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsView
              activeCompany={activeCompany}
              influencers={companyInfluencers}
              isEditUnlocked={isEditUnlocked}
              onRequireUnlock={requireEditUnlock}
              onUpdatePayment={handleUpdatePayment}
              onUpdatePaymentDetails={handleUpdatePaymentDetails}
              onUploadQr={(file, record) =>
                handleUploadQrFile(file, record.companyId, record.id)
              }
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              activeCompany={activeCompany}
              allInfluencers={influencers}
            />
          )}

          {activeTab === 'settings' && !isDemoMode && (
            <SettingsView
              activeCompany={activeCompany}
              allInfluencers={influencers}
              onClearAllData={handleClearAllData}
              themeMode={themeMode}
              onChangeThemeMode={setThemeMode}
              dbStatus={dbStatus}
              dbError={dbError}
              isEditUnlocked={isEditUnlocked}
              onRequireUnlock={requireEditUnlock}
              onLockEditMode={handleLockEditMode}
              onChangeEditPin={handleChangeEditPin}
              isDemoMode={isDemoMode}
              onEnterDemoMode={handleEnterDemoMode}
              onExitDemoMode={handleRequestExitDemoMode}
              onResetDemoData={handleResetDemoData}
            />
          )}
        </main>
      </div>

      {modalOpen && (
        <InfluencerFormModal
          key={editingRecord?.id ?? `new-${activeCompany}`}
          isOpen={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingRecord(null);
          }}
          onSubmit={handleSaveInfluencer}
          onDelete={handleDeleteInfluencer}
          onUploadVideo={handleUploadVideoFile}
          onUploadQr={handleUploadQrFile}
          activeCompany={activeCompany}
          editingRecord={editingRecord}
          availableCampaigns={availableCampaignTitles}
        />
      )}

      <CsvImportModal
        isOpen={importModalOpen}
        activeCompany={activeCompany}
        dbStatus={dbStatus}
        dbError={dbError}
        onClose={() => setImportModalOpen(false)}
        onImport={handleBulkImportInfluencers}
      />

      <EditPinModal
        isOpen={pinModalOpen}
        activeCompany={activeCompany}
        mode={pinModalMode}
        demoHint={isDemoMode && pinModalMode === 'unlock-edit'}
        onClose={() => {
          setPinModalOpen(false);
          setPinModalMode('unlock-edit');
          pendingActionRef.current = null;
        }}
        onVerifyPin={handleVerifyPin}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <DashboardShell />
    </ErrorBoundary>
  );
}
