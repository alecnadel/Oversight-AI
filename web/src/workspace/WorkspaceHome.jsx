import { Link } from 'react-router-dom';
import { CircleDollarSign, Layers, PiggyBank, Users } from 'lucide-react';
import { useApi } from '../lib/api.js';
import PageHeader from '../components/PageHeader.jsx';
import Panel from '../components/Panel.jsx';
import KpiCard from '../components/KpiCard.jsx';
import Badge from '../components/Badge.jsx';
import { money, pct } from '../lib/format.js';

const KIND = {
  cancel: { label: 'Cancel', tone: 'critical' },
  downgrade: { label: 'Downgrade', tone: 'warning' },
  reclaim: { label: 'Reclaim seats', tone: 'warning' },
  review: { label: 'Review', tone: 'neutral' },
};

const STEPS = [
  'Add each AI or SaaS subscription with its plan, seats and monthly cost.',
  'Tell us how much of it you actually use, and how important the tool is.',
  'Set your own efficiency thresholds, then act on the ranked savings list.',
];

export default function WorkspaceHome() {
  const { data, error } = useApi('/api/workspace');

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load your workspace: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading your workspace…</div>;

  const { kpis, recommendations, subscriptions, settings } = data;
  const flaggedByTool = new Map(recommendations.map((rec) => [rec.subscriptionId, rec]));

  return (
    <>
      <PageHeader
        eyebrow="Your workspace"
        title={subscriptions.length ? 'Your AI spend, under control' : 'Let’s map your AI stack'}
        description={
          subscriptions.length
            ? `${kpis.toolCount} tools · ${money(kpis.spend)} committed each month · ${money(kpis.savingsMonthly)} of identified savings against your thresholds.`
            : 'Add the AI and SaaS subscriptions you pay for, and we’ll show what each one returns and where the savings are.'
        }
        actions={
          <Link to="/workspace/subscriptions" className="btn-primary px-4 py-2 text-sm">
            {subscriptions.length ? 'Manage subscriptions' : 'Add your first tool'}
          </Link>
        }
      />

      {subscriptions.length === 0 ? (
        <Panel title="Three steps to your first savings list" subtitle="Takes a couple of minutes">
          <ol className="space-y-3">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="num mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-lime">
                  {index + 1}
                </span>
                <p className="text-sm leading-relaxed text-ink-muted">{step}</p>
              </li>
            ))}
          </ol>
          <Link to="/workspace/subscriptions" className="btn-accent mt-6 px-4 py-2 text-sm">
            Add a subscription
          </Link>
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Monthly AI spend"
              value={money(kpis.spend)}
              hint={`Across ${kpis.toolCount} subscriptions`}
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
              label="Usage against spend"
              value={pct(kpis.utilization)}
              hint={`Average value score ${kpis.avgValue}/100`}
              progress={kpis.utilization}
              icon={Layers}
            />
            <KpiCard
              label="Idle seats"
              value={String(kpis.idleSeats)}
              hint={`of ${kpis.seats} seats unused · ${money(kpis.idleSeatCost)}/mo`}
              icon={Users}
            />
          </div>

          {kpis.flagged > 0 ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber/30 bg-amber-soft px-5 py-3.5">
              <p className="text-sm font-medium text-amber">
                {kpis.flagged} {kpis.flagged === 1 ? 'subscription falls' : 'subscriptions fall'} below your
                efficiency thresholds.
              </p>
              <Link to="/workspace/settings" className="text-xs font-semibold text-amber underline underline-offset-4">
                Adjust thresholds
              </Link>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-moss/30 bg-moss-soft px-5 py-3.5">
              <p className="text-sm font-medium text-moss">Every subscription is above your efficiency thresholds.</p>
              <Link to="/workspace/settings" className="text-xs font-semibold text-moss underline underline-offset-4">
                Review thresholds
              </Link>
            </div>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            <Panel
              className="lg:col-span-2"
              title="Savings actions"
              subtitle={`${recommendations.length} changes worth ${money(kpis.savingsMonthly)} a month`}
              action={
                <Link
                  to="/workspace/settings"
                  className="text-xs font-semibold underline decoration-lime decoration-2 underline-offset-4"
                >
                  Thresholds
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
                      <p className="mt-1 text-[11px] text-ink-muted">{rec.confidence} confidence</p>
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
                  <li className="py-8 text-center text-sm text-ink-muted">
                    No waste detected with your current thresholds. Loosen them in settings to flag more.
                  </li>
                )}
              </ul>
            </Panel>

            <Panel title="Your thresholds" subtitle="Applied to every flag in this workspace">
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Cancel under</dt>
                  <dd className="num font-semibold">{settings.cancelBelowPct}% used</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Downgrade under</dt>
                  <dd className="num font-semibold">{settings.downgradeBelowPct}% used</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Review under</dt>
                  <dd className="num font-semibold">value {settings.reviewScoreBelow}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Reclaim seats</dt>
                  <dd className="num font-semibold">{settings.reclaimMinSeats}+ idle</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Seat idle after</dt>
                  <dd className="num font-semibold">{settings.idleDays} days</dd>
                </div>
              </dl>
              <Link to="/workspace/settings" className="btn-ghost mt-5 w-full py-2 text-xs">
                Change thresholds
              </Link>
              <Link to="/workspace/analysis" className="mt-2 block text-center text-[11px] font-semibold text-ink-muted underline underline-offset-4 hover:text-ink">
                See savings over time
              </Link>
            </Panel>
          </div>

          <div className="mt-4">
            <Panel title="Where the value is" subtitle="Every subscription scored against your thresholds">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                      <th className="pb-2 font-semibold">Tool</th>
                      <th className="pb-2 font-semibold">Category</th>
                      <th className="pb-2 text-right font-semibold">Monthly</th>
                      <th className="pb-2 text-right font-semibold">Used</th>
                      <th className="pb-2 text-right font-semibold">Value</th>
                      <th className="pb-2 text-right font-semibold">Flag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {subscriptions.map((sub) => {
                      const rec = flaggedByTool.get(sub.id);
                      return (
                        <tr key={sub.id}>
                          <td className="py-2.5">
                            <span className="flex items-center gap-2">
                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub.toolColor }} />
                              <span className="font-medium">{sub.toolName}</span>
                              <span className="text-[11px] text-ink-muted">{sub.plan}</span>
                            </span>
                          </td>
                          <td className="py-2.5 text-xs text-ink-muted">{sub.category}</td>
                          <td className="num py-2.5 text-right">{money(sub.monthlyCost)}</td>
                          <td className="num py-2.5 text-right text-ink-muted">{pct(sub.utilization)}</td>
                          <td className="py-2.5 text-right">
                            <span
                              className={`num inline-flex min-w-[34px] justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                                sub.valueScore < settings.reviewScoreBelow
                                  ? 'bg-rose-soft text-rose'
                                  : sub.valueScore < 70
                                    ? 'bg-amber-soft text-amber'
                                    : 'bg-moss-soft text-moss'
                              }`}
                            >
                              {sub.valueScore}
                            </span>
                          </td>
                          <td className="py-2.5 text-right">
                            {rec ? (
                              <Badge tone={KIND[rec.kind].tone}>{KIND[rec.kind].label}</Badge>
                            ) : (
                              <Badge tone="active">Healthy</Badge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        </>
      )}
    </>
  );
}
