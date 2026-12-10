import { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useApi } from '../lib/api.js';
import { useClientFilter } from '../App.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Badge from '../components/Badge.jsx';
import { money, daysAgoLabel } from '../lib/format.js';

const PAGE_SIZE = 12;

const FILTERS = [
  { id: 'all', label: 'All seats' },
  { id: 'idle', label: 'Idle 21+ days' },
  { id: 'active', label: 'Active' },
];

export default function Seats() {
  const { clientId } = useClientFilter();
  const { data, error } = useApi(`/api/seats?clientId=${clientId}`);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [query, filter, clientId]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const needle = query.trim().toLowerCase();
    return data.filter((seat) => {
      if (filter === 'idle' && !seat.idle) return false;
      if (filter === 'active' && seat.idle) return false;
      if (!needle) return true;
      return (
        seat.name.toLowerCase().includes(needle) ||
        seat.email.toLowerCase().includes(needle) ||
        seat.toolName.toLowerCase().includes(needle) ||
        seat.clientName.toLowerCase().includes(needle)
      );
    });
  }, [data, filter, query]);

  if (error) return <div className="card p-8 text-sm text-rose">Couldn’t load seats: {error}</div>;
  if (!data) return <div className="card p-8 text-sm text-ink-muted">Loading seats…</div>;

  const idle = data.filter((seat) => seat.idle);
  const idleCost = idle.reduce((sum, seat) => sum + seat.monthlyCost, 0);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <>
      <PageHeader
        eyebrow="Seats"
        title="Who actually uses what"
        description="Seat-level activity across every AI tool. Idle seats are the fastest saving — no capability lost, just licences reclaimed."
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {[
          { label: 'Licensed seats', value: String(data.length) },
          { label: 'Idle seats', value: `${idle.length} · ${Math.round((idle.length / data.length) * 100)}%` },
          { label: 'Spend on idle seats', value: `${money(idleCost)}/mo` },
        ].map((stat) => (
          <div key={stat.label} className="card px-4 py-3.5">
            <p className="label">{stat.label}</p>
            <p className="num mt-1.5 text-lg font-semibold">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search person, tool or client"
            className="w-64 rounded-full border border-line bg-white py-2 pl-9 pr-3 text-sm outline-none placeholder:text-ink-muted focus:ring-2 focus:ring-lime-dark"
          />
        </div>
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
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-left text-[11px] uppercase tracking-[0.08em] text-ink-muted">
                <th className="px-4 py-3 font-semibold">Person</th>
                <th className="px-4 py-3 font-semibold">Client</th>
                <th className="px-4 py-3 font-semibold">Tool</th>
                <th className="px-4 py-3 text-right font-semibold">Cost</th>
                <th className="px-4 py-3 text-right font-semibold">Credits used</th>
                <th className="px-4 py-3 font-semibold">Last active</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {visible.map((seat) => (
                <tr key={seat.id} className="hover:bg-canvas/60">
                  <td className="px-4 py-3">
                    <span className="block font-medium leading-tight">{seat.name}</span>
                    <span className="block text-[11px] text-ink-muted">{seat.email}</span>
                  </td>
                  <td className="px-4 py-3 text-ink-muted">{seat.clientName}</td>
                  <td className="px-4 py-3">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ backgroundColor: seat.toolColor }} />
                      <span>
                        <span className="block leading-tight">{seat.toolName}</span>
                        <span className="block text-[11px] text-ink-muted">{seat.plan}</span>
                      </span>
                    </span>
                  </td>
                  <td className="num px-4 py-3 text-right">{money(seat.monthlyCost)}</td>
                  <td className="num px-4 py-3 text-right">{seat.creditsUsed.toLocaleString('en-NZ')}</td>
                  <td className={`px-4 py-3 text-xs ${seat.idle ? 'font-semibold text-amber' : 'text-ink-muted'}`}>
                    {daysAgoLabel(seat.lastActiveDays)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={seat.idle ? 'idle' : 'active'}>{seat.idle ? 'Idle' : 'Active'}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-ink-muted">No seats match this search.</p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-ink-muted">
          <span>
            Showing {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
            {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length} seats
          </span>
          <span className="flex items-center gap-2">
            <button
              type="button"
              className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
            >
              Previous
            </button>
            <span className="num">
              {safePage} / {pageCount}
            </span>
            <button
              type="button"
              className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
              disabled={safePage === pageCount}
            >
              Next
            </button>
          </span>
        </div>
      </div>
    </>
  );
}
