import { useState } from 'react';
import { useApi, apiDelete, apiPatch, apiPost } from '../lib/api.js';
import PageHeader from '../components/PageHeader.jsx';
import Panel from '../components/Panel.jsx';
import Badge from '../components/Badge.jsx';
import { money, pct } from '../lib/format.js';

const CATEGORIES = ['Assistant', 'Coding', 'Writing', 'Design', 'Research', 'Meetings', 'Analytics', 'Other'];

const EMPTY = {
  toolName: '',
  vendor: '',
  category: 'Assistant',
  plan: '',
  seats: '1',
  monthlyCost: '',
  creditsIncluded: '',
  creditsUsed: '',
  usagePercent: '50',
  idleSeats: '0',
  usefulness: '3',
  renewalDate: '',
  notes: '',
};

const INPUT =
  'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-lime-dark';

const KIND = {
  cancel: { label: 'Cancel', tone: 'critical' },
  downgrade: { label: 'Downgrade', tone: 'warning' },
  reclaim: { label: 'Reclaim seats', tone: 'warning' },
  review: { label: 'Review', tone: 'neutral' },
};

function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="mt-1.5">{children}</div>
      {hint && <span className="mt-1 block text-[11px] leading-snug text-ink-muted">{hint}</span>}
    </label>
  );
}

export default function WorkspaceSubscriptions() {
  const { data, error, refresh } = useApi('/api/workspace');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const startEdit = (sub) => {
    setEditingId(sub.id);
    setConfirmId(null);
    setNotice(null);
    setForm({
      toolName: sub.toolName,
      vendor: sub.vendor || '',
      category: sub.category,
      plan: sub.plan,
      seats: String(sub.seats),
      monthlyCost: String(sub.monthlyCost),
      creditsIncluded: String(sub.creditsIncluded || ''),
      creditsUsed: String(sub.creditsUsed || ''),
      usagePercent: String(sub.usagePercent),
      idleSeats: String(sub.idleSeats),
      usefulness: String(sub.usefulness),
      renewalDate: sub.renewalDate || '',
      notes: sub.notes || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const submit = async (event) => {
    event.preventDefault();
    const wasEditing = Boolean(editingId);
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        ...form,
        seats: Number(form.seats),
        monthlyCost: Number(form.monthlyCost),
        creditsIncluded: Number(form.creditsIncluded || 0),
        creditsUsed: Number(form.creditsUsed || 0),
        usagePercent: Number(form.usagePercent),
        idleSeats: Number(form.idleSeats),
        usefulness: Number(form.usefulness),
      };
      if (wasEditing) await apiPatch(`/api/workspace/subscriptions/${editingId}`, payload);
      else await apiPost('/api/workspace/subscriptions', payload);
      reset();
      setNotice({
        tone: 'ok',
        text: wasEditing ? 'Subscription updated — your analysis refreshed.' : 'Subscription added — your analysis refreshed.',
      });
      refresh();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (sub) => {
    if (confirmId !== sub.id) {
      setConfirmId(sub.id);
      return;
    }
    try {
      await apiDelete(`/api/workspace/subscriptions/${sub.id}`);
      setConfirmId(null);
      if (editingId === sub.id) reset();
      setNotice({ tone: 'ok', text: `${sub.toolName} removed from your workspace.` });
      refresh();
    } catch (err) {
      setNotice({ tone: 'error', text: err.message });
    }
  };

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load your subscriptions: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading your subscriptions…</div>;

  const { subscriptions, recommendations } = data;
  const flaggedByTool = new Map(recommendations.map((rec) => [rec.subscriptionId, rec]));

  return (
    <>
      <PageHeader
        eyebrow="Subscriptions"
        title="Your AI and SaaS stack"
        description="Add each subscription with its real cost and usage. Credit counts are optional — a usage percentage is enough."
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

      <Panel
        title={editingId ? 'Edit subscription' : 'Add a subscription'}
        subtitle={editingId ? 'Update the cost or usage and the analysis refreshes instantly.' : 'Start with your biggest tool — you can add the rest later.'}
        action={
          editingId && (
            <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={reset}>
              Cancel edit
            </button>
          )
        }
      >
        <form className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" onSubmit={submit}>
          <Field label="Tool name">
            <input className={INPUT} name="toolName" value={form.toolName} onChange={set('toolName')} placeholder="ChatGPT" required />
          </Field>
          <Field label="Vendor">
            <input className={INPUT} name="vendor" value={form.vendor} onChange={set('vendor')} placeholder="OpenAI" />
          </Field>
          <Field label="Category">
            <select className={INPUT} name="category" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Plan">
            <input className={INPUT} name="plan" value={form.plan} onChange={set('plan')} placeholder="Team" />
          </Field>
          <Field label="Seats">
            <input className={INPUT} type="number" min="1" name="seats" value={form.seats} onChange={set('seats')} />
          </Field>
          <Field label="Monthly cost (NZD)">
            <input className={INPUT} type="number" min="0" step="0.01" name="monthlyCost" value={form.monthlyCost} onChange={set('monthlyCost')} placeholder="120" />
          </Field>
          <Field label="How much do you use it?" hint="Share of what you pay for that actually gets used.">
            <div className="flex items-center gap-2">
              <input className={INPUT} type="number" min="0" max="100" name="usagePercent" value={form.usagePercent} onChange={set('usagePercent')} />
              <span className="text-xs text-ink-muted">%</span>
            </div>
          </Field>
          <Field label="Credits included" hint="Optional — overrides the usage % when set.">
            <input className={INPUT} type="number" min="0" name="creditsIncluded" value={form.creditsIncluded} onChange={set('creditsIncluded')} placeholder="0" />
          </Field>
          <Field label="Credits used">
            <input className={INPUT} type="number" min="0" name="creditsUsed" value={form.creditsUsed} onChange={set('creditsUsed')} placeholder="0" />
          </Field>
          <Field label="Idle seats" hint="Seats nobody has used recently.">
            <input className={INPUT} type="number" min="0" name="idleSeats" value={form.idleSeats} onChange={set('idleSeats')} />
          </Field>
          <Field label="How important is it?">
            <select className={INPUT} name="usefulness" value={form.usefulness} onChange={set('usefulness')}>
              <option value="1">1 — Not worth it</option>
              <option value="2">2 — Marginal</option>
              <option value="3">3 — Useful</option>
              <option value="4">4 — Important</option>
              <option value="5">5 — Core tool</option>
            </select>
          </Field>
          <Field label="Renews on">
            <input className={INPUT} type="date" name="renewalDate" value={form.renewalDate} onChange={set('renewalDate')} />
          </Field>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
            <button type="submit" className="btn-primary px-5 py-2 text-sm" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add subscription'}
            </button>
            {editingId && (
              <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={reset} disabled={saving}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </Panel>

      <div className="mt-4">
        <Panel
          title="Tracked subscriptions"
          subtitle={`${subscriptions.length} ${subscriptions.length === 1 ? 'tool' : 'tools'} · ${money(data.kpis.spend)} a month`}
          bodyClassName="p-0"
        >
          {subscriptions.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-muted">
              Nothing tracked yet — add your first subscription above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                    <th className="px-5 py-3 font-semibold">Tool</th>
                    <th className="px-3 py-3 text-right font-semibold">Seats</th>
                    <th className="px-3 py-3 text-right font-semibold">Monthly</th>
                    <th className="px-3 py-3 text-right font-semibold">Used</th>
                    <th className="px-3 py-3 text-right font-semibold">Value</th>
                    <th className="px-3 py-3 text-right font-semibold">Idle</th>
                    <th className="px-3 py-3 text-right font-semibold">Flag</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {subscriptions.map((sub) => {
                    const rec = flaggedByTool.get(sub.id);
                    return (
                      <tr key={sub.id} className={editingId === sub.id ? 'bg-lime-soft/40' : ''}>
                        <td className="px-5 py-3">
                          <span className="flex items-center gap-2">
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: sub.toolColor }} />
                            <span className="font-medium">{sub.toolName}</span>
                          </span>
                          <p className="mt-0.5 text-[11px] text-ink-muted">
                            {[sub.vendor, sub.plan, sub.category].filter(Boolean).join(' · ')}
                          </p>
                        </td>
                        <td className="num px-3 py-3 text-right">{sub.seats}</td>
                        <td className="num px-3 py-3 text-right">{money(sub.monthlyCost)}</td>
                        <td className="num px-3 py-3 text-right text-ink-muted">{pct(sub.utilization)}</td>
                        <td className="num px-3 py-3 text-right">{sub.valueScore}</td>
                        <td className="num px-3 py-3 text-right text-ink-muted">{sub.idleSeats}</td>
                        <td className="px-3 py-3 text-right">
                          {rec ? <Badge tone={KIND[rec.kind].tone}>{KIND[rec.kind].label}</Badge> : <Badge tone="active">Healthy</Badge>}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => startEdit(sub)}>
                              Edit
                            </button>
                            <button
                              type="button"
                              className={`px-3 py-1.5 text-xs ${
                                confirmId === sub.id ? 'btn-primary' : 'btn-ghost text-rose'
                              }`}
                              onClick={() => remove(sub)}
                            >
                              {confirmId === sub.id ? 'Confirm remove' : 'Remove'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
