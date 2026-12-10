import { useState } from 'react';
import { useApi, apiPatch } from '../lib/api.js';
import { useClientFilter } from '../App.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Badge from '../components/Badge.jsx';
import { dateLabel, initials, money } from '../lib/format.js';

export default function Approvals() {
  const { clientId } = useClientFilter();
  const { data, error, refresh } = useApi(`/api/approvals?clientId=${clientId}`);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState(null);
  const [notice, setNotice] = useState(null);

  const decide = async (approval, status) => {
    setBusy(approval.id);
    setNotice(null);
    try {
      await apiPatch(`/api/approvals/${approval.id}`, { status, note: notes[approval.id] || '' });
      refresh();
    } catch (err) {
      setNotice(`Couldn’t record the decision: ${err.message}`);
    } finally {
      setBusy(null);
    }
  };

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load approvals: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading approvals…</div>;

  const pending = data.filter((item) => item.status === 'pending');
  const decided = data.filter((item) => item.status !== 'pending');
  const requestedSpend = pending.reduce((sum, item) => sum + item.monthlyCost, 0);

  return (
    <>
      <PageHeader
        eyebrow="Approvals"
        title="Spend requests, checked before they land"
        description="Every new tool, seat and credit top-up is reviewed against existing usage — so teams get what they need without paying twice."
        actions={
          <span className="rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            {pending.length} pending · {money(requestedSpend)}/mo requested
          </span>
        }
      />

      {notice && (
        <p className="mb-3 rounded-xl border border-rose/30 bg-rose-soft px-4 py-2.5 text-xs font-medium text-rose">
          {notice}
        </p>
      )}

      <div className="space-y-3">
        {pending.map((approval) => (
          <article key={approval.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div className="flex min-w-0 flex-1 gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink text-[11px] font-bold text-lime">
                  {initials(approval.requester)}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold">{approval.toolName}</h2>
                    <Badge tone="neutral">{approval.type}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {approval.requester} · {approval.requesterRole} · {approval.clientName}
                  </p>
                  <p className="mt-2 max-w-2xl text-xs leading-relaxed">{approval.justification}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-[11px] text-ink-muted">
                    <span>{approval.seats ? `${approval.seats} seats` : 'Credit top-up'}</span>
                    <span className="num font-semibold text-ink">{money(approval.monthlyCost)}/mo</span>
                    <span>Requested {dateLabel(approval.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="w-full sm:w-64">
                <input
                  value={notes[approval.id] || ''}
                  onChange={(event) =>
                    setNotes((prev) => ({ ...prev, [approval.id]: event.target.value }))
                  }
                  placeholder="Decision note (optional)"
                  className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-lime-dark"
                />
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    className="btn-primary flex-1 px-3 py-2 text-xs"
                    onClick={() => decide(approval, 'approved')}
                    disabled={busy === approval.id}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn-ghost flex-1 px-3 py-2 text-xs"
                    onClick={() => decide(approval, 'declined')}
                    disabled={busy === approval.id}
                  >
                    Decline
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
        {pending.length === 0 && (
          <div className="card p-10 text-center text-sm text-ink-muted">No requests waiting for a decision.</div>
        )}
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold">Decision history</h2>
      <div className="card divide-y divide-line overflow-hidden">
        {decided.map((approval) => (
          <div key={approval.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium">{approval.toolName}</p>
                <Badge tone={approval.status}>{approval.status}</Badge>
                <span className="text-[11px] text-ink-muted">{approval.clientName}</span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">{approval.decisionNote}</p>
            </div>
            <div className="text-right text-[11px] text-ink-muted">
              <p className="num font-semibold text-ink">{money(approval.monthlyCost)}/mo</p>
              <p className="mt-1">{dateLabel(approval.decidedAt)}</p>
            </div>
          </div>
        ))}
        {decided.length === 0 && <p className="px-5 py-8 text-center text-sm text-ink-muted">No decisions yet.</p>}
      </div>
    </>
  );
}
