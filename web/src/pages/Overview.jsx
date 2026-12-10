import { Link } from 'react-router-dom';
import { CircleDollarSign, Layers, PiggyBank, Users } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { useClientFilter } from '../App.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Panel from '../components/Panel.jsx';
import KpiCard from '../components/KpiCard.jsx';
import Badge from '../components/Badge.jsx';
import SpendTrendChart from '../components/SpendTrendChart.jsx';
import UtilizationRing from '../components/UtilizationRing.jsx';
import ToolSpendBars from '../components/ToolSpendBars.jsx';
import { money, monthLabel, pct } from '../lib/format.js';

const KIND = {
  cancel: { label: 'Cancel', tone: 'critical' },
  downgrade: { label: 'Downgrade', tone: 'warning' },
  reclaim: { label: 'Reclaim seats', tone: 'warning' },
  review: { label: 'Review', tone: 'neutral' },
};

const SEVERITY_DOT = { critical: 'bg-rose', warning: 'bg-amber', info: 'bg-ink-muted' };

export default function Overview() {
  const { clientId, clients } = useClientFilter();
  const { data, error } = useApi(`/api/overview?clientId=${clientId}`);

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load the portfolio: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading portfolio…</div>;

  const { kpis, trend, byTool, recommendations } = data;
  const activeClient = clients.find((client) => client.id === clientId);
  const last = trend[trend.length - 1];
  const period = last ? `${monthLabel(trend[0].month)} – ${monthLabel(last.month)} ${last.month.slice(0, 4)}` : '';
  const lowValue = [...byTool].sort((a, b) => a.valueScore - b.valueScore).slice(0, 5);

  return (
    <>
      <PageHeader
        eyebrow="Cost oversight"
        title={activeClient ? `${activeClient.name}: AI spend under control` : 'Where your AI spend is going'}
        description={
          activeClient
            ? `${activeClient.industry} · ${activeClient.employees} people · ${money(kpis.monthlySpend)} committed each month against a ${money(kpis.budget)} budget.`
            : 'Every subscription, seat and credit across the SME portfolio — with the changes that cut spend without cutting capability.'
        }
        actions={
          <span className="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            {period}
          </span>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Monthly AI spend"
          value={money(kpis.monthlySpend)}
          hint={`${pct(kpis.budgetPct)} of ${money(kpis.budget)} budget`}
          progress={kpis.budgetPct}
          icon={CircleDollarSign}
        />
        <KpiCard
          label="Identified savings"
          value={money(kpis.savingsMonthly)}
          suffix="/mo"
          hint={`${money(kpis.savingsAnnual)} a year at current usage`}
          tone="accent"
          icon={PiggyBank}
        />
        <KpiCard
          label="Idle seats"
          value={String(kpis.idleSeats)}
          hint={`of ${kpis.seats} seats unused 21+ days · ${money(kpis.idleSeatCost)}/mo`}
          icon={Users}
        />
        <KpiCard
          label="Credit utilisation"
          value={pct(kpis.utilization)}
          hint={`across ${kpis.toolCount} tools and ${kpis.clientCount} clients`}
          icon={Layers}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Spend trend"
          subtitle={`Committed subscription spend · ${period}`}
          action={
            <span className="chip border border-line bg-white text-ink-muted">Budget {money(kpis.budget)}/mo</span>
          }
        >
          <SpendTrendChart trend={trend} />
        </Panel>

        <Panel title="Portfolio health" subtitle="Credits used against what you pay for">
          <div className="flex justify-center">
            <UtilizationRing value={kpis.utilization} />
          </div>
          <dl className="mt-5 space-y-3 border-t border-line pt-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Budget headroom</dt>
              <dd className="num font-semibold">{money(Math.max(0, kpis.budget - kpis.monthlySpend))}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Idle seat spend</dt>
              <dd className="num font-semibold text-amber">{money(kpis.idleSeatCost)}/mo</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Tools in portfolio</dt>
              <dd className="num font-semibold">{kpis.toolCount}</dd>
            </div>
          </dl>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Savings opportunities"
          subtitle={`${recommendations.length} changes worth ${money(kpis.savingsMonthly)} a month`}
          action={
            <Link
              to="/subscriptions"
              className="text-xs font-semibold underline decoration-lime decoration-2 underline-offset-4"
            >
              Review subscriptions
            </Link>
          }
          bodyClassName="px-5 py-2"
        >
          <ul className="divide-y divide-line">
            {recommendations.map((rec) => (
              <li key={rec.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={KIND[rec.kind].tone}>{KIND[rec.kind].label}</Badge>
                    <p className="text-sm font-semibold">{rec.title}</p>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{rec.detail}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">
                    {rec.clientName} · {rec.confidence} confidence
                  </p>
                </div>
                <div className="text-right">
                  <p className="num text-sm font-semibold text-moss">
                    +{money(rec.monthlySavings)}
                    <span className="text-[11px] font-medium text-ink-muted">/mo</span>
                  </p>
                  <p className="num text-[11px] text-ink-muted">{money(rec.monthlySavings * 12)}/yr</p>
                </div>
              </li>
            ))}
            {recommendations.length === 0 && (
              <li className="py-6 text-sm text-ink-muted">No waste detected for this selection.</li>
            )}
          </ul>
        </Panel>

        <Panel
          title="Needs attention"
          subtitle={`${data.alertCount} open alerts`}
          action={
            <Link
              to="/alerts"
              className="text-xs font-semibold underline decoration-lime decoration-2 underline-offset-4"
            >
              All alerts
            </Link>
          }
          bodyClassName="px-4 py-3"
        >
          <ul className="space-y-2">
            {(data.alerts || []).map((alert) => (
              <li key={alert.id} className="rounded-xl border border-line p-3">
                <div className="flex items-start gap-2">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${SEVERITY_DOT[alert.severity]}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-snug">{alert.title}</p>
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {alert.clientName} · {alert.type}
                    </p>
                  </div>
                </div>
              </li>
            ))}
            {(data.alerts || []).length === 0 && (
              <li className="py-6 text-center text-sm text-ink-muted">Nothing needs attention.</li>
            )}
          </ul>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Spend by tool" subtitle="Monthly commitment across the portfolio">
          <ToolSpendBars tools={byTool} />
        </Panel>

        <Panel title="Least value per dollar" subtitle="The first tools to challenge at renewal">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                <th className="pb-2 font-semibold">Tool</th>
                <th className="pb-2 text-right font-semibold">Spend</th>
                <th className="pb-2 text-right font-semibold">Used</th>
                <th className="pb-2 text-right font-semibold">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {lowValue.map((tool) => (
                <tr key={tool.toolId}>
                  <td className="py-2.5">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: tool.color }} />
                      <span className="font-medium">{tool.name}</span>
                    </span>
                  </td>
                  <td className="num py-2.5 text-right">{money(tool.spend)}</td>
                  <td className="num py-2.5 text-right text-ink-muted">{pct(tool.utilization)}</td>
                  <td className="py-2.5 text-right">
                    <span
                      className={`num inline-flex min-w-[34px] justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                        tool.valueScore < 45
                          ? 'bg-rose-soft text-rose'
                          : tool.valueScore < 60
                            ? 'bg-amber-soft text-amber'
                            : 'bg-moss-soft text-moss'
                      }`}
                    >
                      {tool.valueScore}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
    </>
  );
}
