import React from 'react';
import { CheckCircle2, CreditCard, Megaphone, Users } from 'lucide-react';
import { COMPANIES, CampaignRecord, CompanyId, InfluencerRecord } from '../types/influencer';
import { formatCompactINR } from '../utils/formatters';

interface KpiCardsProps {
  activeCompany: CompanyId;
  influencers: InfluencerRecord[];
  campaigns: CampaignRecord[];
}

export const KpiCards: React.FC<KpiCardsProps> = ({
  activeCompany,
  influencers,
  campaigns,
}) => {
  const brand = COMPANIES[activeCompany];
  const totalInfluencers = influencers.length;
  const activeCampaigns = campaigns.filter((c) => c.status === 'Active').length;
  const totalPayments = influencers.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const completedOrActive = influencers.filter(
    (i) => i.status === 'Active' || i.status === 'Completed'
  ).length;
  const successRate =
    totalInfluencers > 0 ? Math.round((completedOrActive / totalInfluencers) * 100) : 0;
  const totalReels = influencers.reduce((sum, item) => sum + (Number(item.reelsCount) || 0), 0);
  const totalPosts = influencers.reduce((sum, item) => sum + (Number(item.postsCount) || 0), 0);

  const cards = [
    {
      label: 'Total Influencers',
      value: String(totalInfluencers),
      subtext: `${totalReels} reels · ${totalPosts} posts contracted`,
      icon: Users,
      iconBg: `${brand.subtleBgClass} ${brand.subtleTextClass}`,
    },
    {
      label: 'Active Campaigns',
      value: String(activeCampaigns),
      subtext: `${campaigns.length} total campaigns`,
      icon: Megaphone,
      iconBg: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
    {
      label: 'Total Payments',
      value: formatCompactINR(totalPayments),
      subtext: `${influencers.filter((i) => i.paymentStatus === 'Paid').length} creators settled`,
      icon: CreditCard,
      iconBg: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    },
    {
      label: 'Delivery Rate',
      value: `${successRate}%`,
      subtext: `${completedOrActive} active or completed`,
      icon: CheckCircle2,
      iconBg: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
    },
  ];

  return (
    <section aria-label="Company KPI overview" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`bg-white dark:bg-slate-900 border ${brand.accentBorderClass} rounded-xl p-5 flex items-start gap-4 transition-colors duration-200`}
          >
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums leading-tight">
                {card.value}
              </p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
                {card.label}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums truncate">
                {card.subtext}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
};
