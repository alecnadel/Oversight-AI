import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApi, apiDelete, apiPut } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Panel from '../components/Panel.jsx';

const INPUT =
  'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-lime-dark';

function Field({ label, hint, suffix, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="mt-1.5 flex items-center gap-2">
        {children}
        {suffix && <span className="text-xs text-ink-muted">{suffix}</span>}
      </div>
      {hint && <span className="mt-1 block text-[11px] leading-snug text-ink-muted">{hint}</span>}
    </label>
  );
}

export default function WorkspaceSettings() {
  const { signout } = useAuth();
  const navigate = useNavigate();
  const { data, error, refresh } = useApi('/api/workspace');
  const [form, setForm] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (data && !form) setForm({ ...data.settings });
  }, [data, form]);

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load your thresholds: {error}</div>;
  if (!data || !form) return <div className="card p-8 text-sm text-ink-muted">Loading your thresholds…</div>;

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        cancelBelowPct: Number(form.cancelBelowPct),
        downgradeBelowPct: Number(form.downgradeBelowPct),
        reclaimMinSeats: Number(form.reclaimMinSeats),
        reviewScoreBelow: Number(form.reviewScoreBelow),
        idleDays: Number(form.idleDays),
      };
      const result = await apiPut('/api/workspace/settings', payload);
      setForm({ ...result.settings });
      setNotice({ tone: 'ok', text: 'Thresholds saved — your savings list and warnings use them now.' });
      refresh();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const resetDefaults = () => {
    setForm({ cancelBelowPct: 25, downgradeBelowPct: 45, reclaimMinSeats: 2, reviewScoreBelow: 55, idleDays: 21 });
    setNotice(null);
  };

  const deleteAccount = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setDeleting(true);
    try {
      await apiDelete('/api/auth/account');
      await signout();
      navigate('/', { replace: true });
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Thresholds"
        title="Decide what counts as waste"
        description="A cautious finance team may want a low cancellation cut-off; a solo operator may only want a nudge at very low usage. These thresholds drive every flag in your workspace."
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

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Efficiency thresholds" subtitle="Percentage of what you pay for that actually gets used">
          <form className="grid gap-5 sm:grid-cols-2" onSubmit={submit}>
            <Field label="Cancel below" suffix="% used" hint="Below this, the tool is flagged to cancel outright.">
              <input className={INPUT} type="number" min="1" max="99" name="cancelBelowPct" value={form.cancelBelowPct} onChange={set('cancelBelowPct')} />
            </Field>
            <Field label="Downgrade below" suffix="% used" hint="Between the cancel and downgrade cut-offs, a smaller plan is suggested.">
              <input className={INPUT} type="number" min="2" max="100" name="downgradeBelowPct" value={form.downgradeBelowPct} onChange={set('downgradeBelowPct')} />
            </Field>
            <Field label="Reclaim seats when" suffix="idle seats" hint="Flags unused seats once this many are dormant.">
              <input className={INPUT} type="number" min="1" max="50" name="reclaimMinSeats" value={form.reclaimMinSeats} onChange={set('reclaimMinSeats')} />
            </Field>
            <Field label="Review below value" suffix="/ 100" hint="Value score blends utilisation with how important you say the tool is.">
              <input className={INPUT} type="number" min="1" max="100" name="reviewScoreBelow" value={form.reviewScoreBelow} onChange={set('reviewScoreBelow')} />
            </Field>
            <Field label="Seat counts as idle after" suffix="days" hint="Used when you record idle seats on a subscription.">
              <input className={INPUT} type="number" min="1" max="120" name="idleDays" value={form.idleDays} onChange={set('idleDays')} />
            </Field>

            <div className="flex items-end gap-2 sm:col-span-2">
              <button type="submit" className="btn-primary px-5 py-2 text-sm" disabled={saving}>
                {saving ? 'Saving…' : 'Save thresholds'}
              </button>
              <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={resetDefaults} disabled={saving}>
                Reset to defaults
              </button>
            </div>
          </form>
        </Panel>

        <Panel title="What this means today" subtitle="Your live analysis with these rules">
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Flagged subscriptions</dt>
              <dd className="num font-semibold">{data.kpis.flagged} of {data.kpis.toolCount}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Identified savings</dt>
              <dd className="num font-semibold text-moss">${data.kpis.savingsMonthly}/mo</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Average value score</dt>
              <dd className="num font-semibold">{data.kpis.avgValue}/100</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">Idle seats</dt>
              <dd className="num font-semibold">{data.kpis.idleSeats}</dd>
            </div>
          </dl>
          <p className="mt-5 rounded-xl bg-canvas p-3 text-[11px] leading-relaxed text-ink-muted">
            Flags run in order: cancel → downgrade → reclaim seats → review. Only one action is raised per
            subscription, so savings never double-count.
          </p>
          <Link to="/workspace" className="btn-ghost mt-4 w-full py-2 text-xs">
            Back to dashboard
          </Link>
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="Test account" subtitle="This account and its workspace live in the prototype’s local store.">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-xs leading-relaxed text-ink-muted">
              Deleting removes your subscriptions, thresholds and check-ins immediately. You can create a new
              test account at any time.
            </p>
            <button
              type="button"
              className={confirmDelete ? 'btn-primary px-4 py-2 text-xs' : 'btn-ghost px-4 py-2 text-xs text-rose'}
              onClick={deleteAccount}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : confirmDelete ? 'Confirm delete account' : 'Delete my account'}
            </button>
          </div>
        </Panel>
      </div>
    </>
  );
}
