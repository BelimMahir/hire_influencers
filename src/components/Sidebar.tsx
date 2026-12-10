import React from 'react';
import {
  ArrowRight,
  BarChart3,
  CreditCard,
  LayoutGrid,
  Megaphone,
  PanelLeftClose,
  X,
} from 'lucide-react';
import { COMPANIES, CompanyId, SidebarTab } from '../types/influencer';

interface SidebarProps {
  activeCompany: CompanyId;
  activeTab: SidebarTab;
  onSelectTab: (tab: SidebarTab) => void;
  onOpenHireModal: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  desktopOpen: boolean;
  onCloseDesktop: () => void;
}

const NAV_ITEMS: { id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'hub', label: 'Influencer Hub', icon: LayoutGrid },
  { id: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeCompany,
  activeTab,
  onSelectTab,
  onOpenHireModal,
  mobileOpen,
  onCloseMobile,
  desktopOpen,
  onCloseDesktop,
}) => {
  const brand = COMPANIES[activeCompany];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-[260px] select-none transition-colors duration-200">
      {/* Brand Logo Zone — dynamically switches to exact company logo in optimal frame */}
      <div className="px-4 pt-3.5 pb-4 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: brand.accentHex }}
              aria-hidden="true"
            />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
              {brand.name}
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onCloseDesktop}
            title="Close sidebar"
            aria-label="Close sidebar"
            className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white shrink-0 cursor-pointer transition-colors"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`w-full rounded-xl overflow-hidden border transition-colors duration-150 flex items-center justify-center h-24 ${
            brand.logoBg === 'dark'
              ? 'bg-neutral-950 border-neutral-800 px-2'
              : 'bg-white border-slate-200 dark:border-slate-700 px-3 py-2'
          }`}
        >
          <img
            src={brand.logoUrl}
            alt={`${brand.name} logo`}
            referrerPolicy="no-referrer"
            className={brand.sidebarLogoClass}
          />
        </div>

        <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center truncate">
          {brand.tagline}
        </p>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                isActive
                  ? `${brand.subtleBgClass} ${brand.subtleTextClass}`
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom CTA Block */}
      <div className="p-4 border-t border-slate-100 dark:border-slate-800">
        <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              Grow {brand.name} with the Right Creators
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Add newly hired influencers and sync reel deliverables live.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onOpenHireModal();
              onCloseMobile();
            }}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap ${brand.activeButtonClass}`}
          >
            <span>Hire Influencer</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar (collapsible) */}
      {desktopOpen && (
        <aside className="hidden lg:block shrink-0 h-screen sticky top-0">{sidebarContent}</aside>
      )}

      {/* Mobile slide-over sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
