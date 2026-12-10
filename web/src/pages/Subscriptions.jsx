import { useMemo, useState } from 'react';
import { useApi } from '../lib/api.js';
import { useClientFilter } from '../App.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Badge from '../components/Badge.jsx';
import ProgressBar, { utilisationTone } from '../components/ProgressBar.jsx';
import { money, pct, dateLabel } from '../lib/format.js';

const FILTERS = [
  { id: 'all', label: 'All subscriptions' },
  { id: 'low', label: 'Low utilisation' },
  { id: 'idle', label: 'Idle seats' },
  { id: 'value', label: 'Low value' },
];

const SIGNAL = {
  cancel: { label: 'Cancel', tone: 'critical' },
  downgrade: { label: 'Downgrade', tone: 'warning' },
  reclaim: { label: 'Reclaim', tone: 'warning' },
  review: { label: 'Review', tone: 'neutral' },
};

export default function Subscriptions() {
  const { clientId } = useClientFilter();
  const { data, error } = useApi(`/api/subscriptions?clientId=${clientId}`);
  const [filter, setFilter] = useState('all');

  const rows = useMemo(() => {
    if (!data) return [];
    const filtered = data.filter((sub) => {
      if (filter === 'low') return sub.utilization < 0.45;
      if (filter === 'idle') return sub.idleSeats > 0;
      if (filter === 'value') return sub.valueScore < 55;
      return true;
    });
    return [...filtered].sort((a, b) => b.monthlyCost - a.monthlyCost);
  }, [data, filter]);

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load subscriptions: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading subscriptions…</div>;

  const spend = data.reduce((sum, sub) => sum + sub.monthlyCost, 0);
  const seats = data.reduce((sum, sub) => sum + sub.seats, 0);
  const idleSeats = data.reduce((sum, sub) => sum + sub.idleSeats, 0);
  const flagged = data.filter((sub) => sub.signal).length;

  return (
    <>
      <PageHeader
        eyebrow="Subscriptions"
        title="Every AI subscription, one ledger"
        description="Renewal dates, seat counts, credit burn and value scores in one place — so the next renewal decision is evidence-based."
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Monthly commitment', value: money(spend) },
          { label: 'Subscriptions', value: String(data.length) },
          { label: 'Seats', value: `${seats} · ${idleSeats} idle` },
          { label: 'Flagged for action', value: String(flagged) },
        ].map((stat) => (
          <div key={stat.label} className="card px-4 py-3.5">
            <p className="label">{stat.label}</p>
            <p className="num mt-1.5 text-lg font-semibold">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setFilter(option.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === option.id
                ? 'border-ink bg-ink text-white'
                : 'border-line bg-white text-ink-muted hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-left text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                <th className="px-4 py-3 font-semibold">Tool</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Plan</th>
                <th className="px-4 py-3 text-right font-semibold">Seats</th>
                <th className="px-4 py-3 text-right font-semibold">Monthly</th>
                <th className="px-4 py-3 font-semibold">Utilisation</th>
                <th className="px-4 py-3 text-right font-semibold">Value</th>
                <th className="px-4 py-3 font-semibold">Renewal</th>
                <th className="px-4 py-3 font-semibold">Signal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((sub) => (
                <tr key={sub.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub.toolColor }} />
                      <span>
                        <span className="block font-medium leading-tight">{sub.toolName}</span>
                        <span className="block text-[11px] text-ink-muted">{sub.toolVendor}</span>
                      </span>
                    </span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{sub.clientName}</td>
                  <td className="px-4 py-3">{sub.plan}</td>
                  <td className="num px-4 py-3 text-right">
                    {sub.seats}
                    {sub.idleSeats > 0 && (
                      <span className="ml-1.5 rounded bg-amber-soft px-1 py-0.5 text-[10px] font-semibold text-amber">
                        {sub.idleSeats} idle
                      </span>
                    )}
                  </td>
                  <td className="num px-4 py-3 text-right font-semibold">{money(sub.monthlyCost)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <ProgressBar
                        value={sub.utilization}
                        tone={utilisationTone(sub.utilization)}
                        className="w-20"
                      />
                      <span className="num text-xs text-ink-muted">{pct(sub.utilization)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`num inline-flex min-w-[34px] justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold ${
                        sub.valueScore < 45
                          ? 'bg-rose-soft text-rose'
                          : sub.valueScore < 60
                            ? 'bg-amber-soft text-amber'
                            : 'bg-moss-soft text-moss'
                      }`}
                    >
                      {sub.valueScore}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-ink-muted">{dateLabel(sub.renewalDate)}</td>
                  <td className="px-4 py-3">
                    {sub.signal ? (
                      <Badge tone={SIGNAL[sub.signal.kind].tone}>{SIGNAL[sub.signal.kind].label}</Badge>
                    ) : (
                      <span className="text-xs text-ink-muted">Healthy</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-ink-muted">Nothing matches this filter.</p>
        )}
      </div>
    </>
  );
}
