import { useClientFilter } from '../App.jsx';

export default function TopBar() {
  const { clientId, setClientId, clients } = useClientFilter();
  const cycle = new Date().toLocaleDateString('en-NZ', { month: 'short', year: 'numeric' });

  return (
    <div className="border-b border-line bg-canvas/85 px-4 py-3 backdrop-blur sm:px-6 lg:sticky lg:top-0 lg:z-30 lg:px-10">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2">
          <span className="label">Client</span>
          <select
            value={clientId}
            onChange={(event) => setClientId(event.target.value)}
            className="rounded-full border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink shadow-card outline-none focus:ring-2 focus:ring-lime-dark"
          >
            <option value="all">All clients ({clients.length})</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-xs text-ink-muted sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-moss" />
            Synced just now
          </span>
          <span className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-muted">
            {cycle} cycle
          </span>
        </div>
      </div>
    </div>
  );
}
