import { useNavigate } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { useClientFilter } from '../App.jsx';
import PageHeader from '../components/PageHeader.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import { money, pct } from '../lib/format.js';

export default function Clients() {
  const { data, error } = useApi('/api/clients');
  const { setClientId } = useClientFilter();
  const navigate = useNavigate();

  const openClient = (id) => {
    setClientId(id);
    navigate('/subscriptions');
  };

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load clients: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading clients…</div>;

  return (
    <>
      <PageHeader
        eyebrow="Clients"
        title="The SME portfolio"
        description="Each business under oversight, with the spend, savings potential and open risks for this cycle."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {data.map((client) => (
          <article key={client.id} className="card flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">{client.name}</h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {client.industry} · {client.employees} people
                </p>
              </div>
              <span
                className={`chip ${
                  client.budgetPct >= 0.9 ? 'bg-rose-soft text-rose' : 'bg-moss-soft text-moss'
                }`}
              >
                {pct(client.budgetPct)} budget
              </span>
            </div>

            <div className="mt-4">
              <div className="flex items-baseline justify-between text-xs text-ink-muted">
                <span>
                  <span className="num text-base font-semibold text-ink">{money(client.spend)}</span> / {money(client.budget)} a month
                </span>
                <span>{client.subscriptions} tools</span>
              </div>
              <ProgressBar
                value={client.budgetPct}
                tone={client.budgetPct >= 0.9 ? 'rose' : client.budgetPct >= 0.85 ? 'amber' : 'moss'}
                className="mt-2"
              />
            </div>

            <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-xs">
              <div>
                <dt className="text-ink-muted">Savings</dt>
                <dd className="num mt-0.5 font-semibold text-moss">{money(client.savings)}/mo</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Idle seats</dt>
                <dd className="num mt-0.5 font-semibold">
                  {client.idleSeats} / {client.seats}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Open alerts</dt>
                <dd className="num mt-0.5 font-semibold">{client.openAlerts}</dd>
              </div>
            </dl>

            <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4">
              <p className="text-[11px] text-ink-muted">
                {client.contact} · {client.contactRole}
              </p>
              <button
                type="button"
                onClick={() => openClient(client.id)}
                className="btn-ghost px-3 py-1.5 text-xs"
              >
                View spend <ArrowUpRight size={13} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
