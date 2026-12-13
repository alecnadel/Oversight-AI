import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi, apiPost } from '../lib/api.js';
import PageHeader from '../components/PageHeader.jsx';
import Panel from '../components/Panel.jsx';
import CheckinTrend from '../components/CheckinTrend.jsx';
import { money, pct } from '../lib/format.js';

const dayLabel = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' });

export default function WorkspaceAnalysis() {
  const { data, error, refresh } = useApi('/api/workspace');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load your analysis: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading your analysis…</div>;

  const { kpis, checkins, subscriptions } = data;

  const logCheckin = async () => {
    setBusy(true);
    setNotice(null);
    try {
      await apiPost('/api/workspace/checkins');
      setNotice({ tone: 'ok', text: 'Today’s check-in logged — the trend updates with it.' });
      refresh();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setBusy(false);
    }
  };

  const history = [...checkins].reverse();
  const savedPerMonth = kpis.savingsMonthly;
  const reduction = kpis.spend ? Math.min(1, savedPerMonth / kpis.spend) : 0;

  return (
    <>
      <PageHeader
        eyebrow="Analysis"
        title="How your savings move over time"
        description="Each check-in snapshots spend, usage and identified savings. Compare them as you cancel, downgrade or reclaim seats."
        actions={
          <button
            type="button"
            className="btn-primary px-4 py-2 text-sm"
            onClick={logCheckin}
            disabled={busy || subscriptions.length === 0}
          >
            {busy ? 'Logging…' : 'Log today’s check-in'}
          </button>
        }
      />

      {notice && (
        <p
          className={`mb-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            notice.tone === 'error' ? 'border-rose/30 bg-rose-soft text-rose' : 'border-moss/30 bg-moss-soft text-moss'
          }`}
        >
          {notice.text}
        </p>
      )}

      {subscriptions.length === 0 ? (
        <Panel title="No subscriptions to analyse yet">
          <p className="text-sm text-ink-muted">
            Add your AI and SaaS subscriptions first — the analysis builds from what you enter.
          </p>
          <Link to="/workspace/subscriptions" className="btn-primary mt-5 px-4 py-2 text-sm">
            Add a subscription
          </Link>
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel
              className="lg:col-span-2"
              title="If you act on every recommendation"
              subtitle={`${kpis.flagged} actions · ${money(savedPerMonth)} a month`}
            >
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="label">Today</p>
                  <p className="num mt-1.5 text-xl font-semibold">{money(kpis.spend)}<span className="text-xs font-medium text-ink-muted">/mo</span></p>
                  <p className="mt-1 text-[11px] text-ink-muted">{pct(kpis.utilization)} usage against spend</p>
                </div>
                <div>
                  <p className="label">After actions</p>
                  <p className="num mt-1.5 text-xl font-semibold text-moss">{money(kpis.spendAfterActions)}<span className="text-xs font-medium text-ink-muted">/mo</span></p>
                  <p className="mt-1 text-[11px] text-ink-muted">{pct(1 - reduction)} of today’s spend</p>
                </div>
                <div>
                  <p className="label">Saved in 12 months</p>
                  <p className="num mt-1.5 text-xl font-semibold">{money(kpis.savingsAnnual)}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">At current usage and prices</p>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span>Current spend</span>
                  <span className="num">{money(kpis.spend)}</span>
                </div>
                <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-canvas">
                  <div className="flex h-full">
                    <div className="h-full bg-ink" style={{ width: `${(1 - reduction) * 100}%` }} />
                    <div className="h-full bg-lime" style={{ width: `${reduction * 100}%` }} />
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-4 text-[11px] text-ink-muted">
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-ink" /> Kept after actions</span>
                  <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-lime" /> Identified savings</span>
                </div>
              </div>
            </Panel>

            <Panel title="Check-in history" subtitle="One snapshot per day">
              <dl className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Check-ins logged</dt>
                  <dd className="num font-semibold">{checkins.length}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Latest</dt>
                  <dd className="num font-semibold">{checkins.length ? dayLabel(checkins[checkins.length - 1].date) : '—'}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-ink-muted">Tools tracked</dt>
                  <dd className="num font-semibold">{kpis.toolCount}</dd>
                </div>
              </dl>
              <p className="mt-5 rounded-xl bg-canvas p-3 text-[11px] leading-relaxed text-ink-muted">
                A check-in is also recorded automatically whenever you add or update a subscription, so the
                timeline reflects the analysis at that moment.
              </p>
            </Panel>
          </div>

          <div className="mt-4">
            <Panel title="Spend and savings over time" subtitle="From your logged check-ins">
              <CheckinTrend checkins={checkins} />
            </Panel>
          </div>

          <div className="mt-4">
            <Panel title="Check-in log" subtitle="Newest first" bodyClassName="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                      <th className="px-5 py-3 font-semibold">Date</th>
                      <th className="px-3 py-3 text-right font-semibold">Monthly spend</th>
                      <th className="px-3 py-3 text-right font-semibold">Usage</th>
                      <th className="px-3 py-3 text-right font-semibold">Identified savings</th>
                      <th className="px-3 py-3 text-right font-semibold">Idle seats</th>
                      <th className="px-5 py-3 text-right font-semibold">Tools</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {history.map((entry) => (
                      <tr key={entry.date}>
                        <td className="px-5 py-3 font-medium">{dayLabel(entry.date)}</td>
                        <td className="num px-3 py-3 text-right">{money(entry.spend)}</td>
                        <td className="num px-3 py-3 text-right text-ink-muted">{pct(entry.utilization)}</td>
                        <td className="num px-3 py-3 text-right text-moss">{money(entry.savings)}</td>
                        <td className="num px-3 py-3 text-right text-ink-muted">{entry.idleSeats}</td>
                        <td className="num px-5 py-3 text-right text-ink-muted">{entry.tools}</td>
                      </tr>
                    ))}
                    {history.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-5 py-8 text-center text-sm text-ink-muted">
                          No check-ins yet — log one above to start the history.
                        </td>
                      </tr>
                    )}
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
