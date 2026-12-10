import { money, pct } from '../lib/format.js';

export default function ToolSpendBars({ tools }) {
  const max = Math.max(...tools.map((t) => t.spend), 1);

  return (
    <ul className="space-y-4">
      {tools.map((tool) => (
        <li key={tool.toolId}>
          <div className="flex items-center justify-between gap-3 text-sm">
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: tool.color }} />
              <span className="truncate font-medium">{tool.name}</span>
              <span className="hidden shrink-0 text-[11px] text-ink-muted sm:inline">{tool.category}</span>
            </div>
            <span className="num shrink-0 font-semibold">{money(tool.spend)}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-canvas">
              <div
                className="h-full rounded-full"
                style={{ width: `${(tool.spend / max) * 100}%`, backgroundColor: tool.color }}
              />
            </div>
            <span className="num w-9 shrink-0 text-right text-[11px] text-ink-muted">{pct(tool.utilization)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
