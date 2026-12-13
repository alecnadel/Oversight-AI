import { useState } from 'react';
import { useApi, apiPatch, apiPost } from '../lib/api.js';
import { useClientFilter } from '../App.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Badge from '../components/Badge.jsx';
import { dateLabel } from '../lib/format.js';

const TABS = [
  { id: 'open', label: 'Open' },
  { id: 'acknowledged', label: 'Acknowledged' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'all', label: 'All' },
];

const DOT = { critical: 'bg-rose', warning: 'bg-amber', info: 'bg-ink-muted' };

export default function Alerts() {
  const { clientId } = useClientFilter();
  const { data, error, refresh } = useApi(`/api/alerts?clientId=${clientId}`);
  const [tab, setTab] = useState('open');
  const [busy, setBusy] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [notice, setNotice] = useState(null);

  const update = async (alert, status) => {
    setBusy(alert.id);
    setNotice(null);
    try {
      await apiPatch(`/api/alerts/${alert.id}`, { status });
      refresh();
    } catch (err) {
      setNotice({ tone: 'error', text: `Couldn’t update “${alert.title}”: ${err.message}` });
    } finally {
      setBusy(null);
    }
  };

  const recheckUsage = async () => {
    setSyncing(true);
    setNotice(null);
    try {
      const summary = await apiPost('/api/alerts/sync');
      const changes = [
        summary.created && `${summary.created} new`,
        summary.reopened && `${summary.reopened} reopened`,
        summary.updated && `${summary.updated} updated`,
        summary.resolved && `${summary.resolved} cleared`,
      ].filter(Boolean);
      setNotice({
        tone: 'ok',
        text: changes.length
          ? `Usage re-checked — ${changes.join(', ')}.`
          : 'Usage re-checked — every tool is above its efficiency threshold.',
      });
      refresh();
    } catch (err) {
      setNotice({ tone: 'error', text: `Couldn’t re-check usage: ${err.message}` });
    } finally {
      setSyncing(false);
    }
  };

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load alerts: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading alerts…</div>;

  const countFor = (id) => (id === 'all' ? data.length : data.filter((a) => a.status === id).length);
  const visible = tab === 'all' ? data : data.filter((alert) => alert.status === tab);

  return (
    <>
      <PageHeader
        eyebrow="Alerts"
        title="What needs a decision this cycle"
        description="Raised automatically when a tool drops below its efficiency threshold, alongside budget, renewal and overlap notices."
        actions={
          <button
            type="button"
            className="btn-ghost px-3.5 py-1.5 text-xs"
            onClick={recheckUsage}
            disabled={syncing}
          >
            {syncing ? 'Checking…' : 'Re-check usage'}
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => setTab(option.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === option.id ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink-muted hover:text-ink'
            }`}
          >
            {option.label}
            <span className={`num ml-1.5 ${tab === option.id ? 'text-white/60' : 'text-ink-muted'}`}>
              {countFor(option.id)}
            </span>
          </button>
        ))}
      </div>

      {notice && (
        <p
          className={`mb-3 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            notice.tone === 'error'
              ? 'border-rose/30 bg-rose-soft text-rose'
              : 'border-moss/30 bg-moss-soft text-moss'
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="space-y-3">
        {visible.map((alert) => (
          <article key={alert.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 gap-3">
                <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[alert.severity]}`} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={alert.severity}>{alert.severity}</Badge>
                    <Badge tone="neutral">{alert.type}</Badge>
                    {alert.status !== 'open' && <Badge tone={alert.status}>{alert.status}</Badge>}
                  </div>
                  <h2 className="mt-2 text-sm font-semibold leading-snug">{alert.title}</h2>
                  <p className="mt-1 max-w-3xl text-xs leading-relaxed text-ink-muted">{alert.detail}</p>
                  <p className="mt-2 text-[11px] text-ink-muted">
                    {alert.clientName}
                    {alert.toolName ? ` · ${alert.toolName}` : ''} · raised {dateLabel(alert.createdAt)}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {alert.status === 'open' && (
                  <button
                    type="button"
                    className="btn-ghost px-3.5 py-1.5 text-xs"
                    onClick={() => update(alert, 'acknowledged')}
                    disabled={busy === alert.id}
                  >
                    Acknowledge
                  </button>
                )}
                {alert.status !== 'resolved' && (
                  <button
                    type="button"
                    className="btn-primary px-3.5 py-1.5 text-xs"
                    onClick={() => update(alert, 'resolved')}
                    disabled={busy === alert.id}
                  >
                    {busy === alert.id ? 'Saving…' : 'Resolve'}
                  </button>
                )}
              </div>
            </div>
          </article>
        ))}
        {visible.length === 0 && (
          <div className="card p-10 text-center text-sm text-ink-muted">Nothing in this bucket.</div>
        )}
      </div>
    </>
  );
}
