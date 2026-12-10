import React from 'react';
import { COMPANIES, COMPANY_ORDER, CompanyId } from '../types/influencer';

interface CompanySwitcherProps {
  activeCompany: CompanyId;
  onChangeCompany: (companyId: CompanyId) => void;
}

export const CompanySwitcher: React.FC<CompanySwitcherProps> = ({
  activeCompany,
  onChangeCompany,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Select company workspace"
      className="grid grid-cols-3 md:inline-flex md:items-center gap-1.5 p-1 bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl w-full md:w-auto transition-colors duration-200"
    >
      {COMPANY_ORDER.map((companyId) => {
        const company = COMPANIES[companyId];
        const isActive = activeCompany === companyId;

        return (
          <button
            key={companyId}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChangeCompany(companyId)}
            className={`relative flex flex-col sm:flex-row items-center justify-center gap-1.5 sm:gap-2 lg:gap-2.5 px-2 py-2 sm:px-3 sm:py-2 lg:px-4 rounded-lg text-xs lg:text-sm font-medium transition-all duration-200 min-w-0 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 dark:focus-visible:ring-white/30 ${
              isActive
                ? `${company.activeButtonClass} shadow-sm`
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700/70'
            }`}
          >
            <span
              className={`w-12 h-8 sm:w-12 sm:h-8 lg:w-14 lg:h-9 rounded-lg overflow-hidden flex items-center justify-center shrink-0 border transition-transform duration-200 ${
                isActive ? 'scale-105' : ''
              } ${
                company.logoBg === 'dark'
                  ? 'bg-neutral-950 border-neutral-700'
                  : 'bg-white border-slate-200/90'
              }`}
            >
              <img
                src={company.logoUrl}
                alt=""
                referrerPolicy="no-referrer"
                className={company.chipLogoClass}
              />
            </span>

            <span className="text-[11px] sm:text-xs lg:text-sm font-semibold leading-tight truncate max-w-full whitespace-nowrap">
              {company.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};
