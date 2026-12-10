import { useState } from 'react';
import { money, monthLabel } from '../lib/format.js';

const W = 720;
const H = 250;
const PAD = { top: 18, right: 14, bottom: 30, left: 48 };

export default function SpendTrendChart({ trend }) {
  const [hover, setHover] = useState(null);

  if (!trend || trend.length < 2) {
    return <p className="py-10 text-center text-sm text-ink-muted">Not enough history yet.</p>;
  }

  const max = Math.max(...trend.map((t) => Math.max(t.spend, t.budget))) * 1.15;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (i * innerW) / (trend.length - 1);
  const y = (v) => PAD.top + innerH - (v / max) * innerH;

  const linePath = trend.map((t, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(t.spend).toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${x(trend.length - 1)},${PAD.top + innerH} L${x(0)},${PAD.top + innerH} Z`;
  const budgetPath = trend.map((t, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(t.budget)}`).join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const point = hover === null ? null : trend[hover];

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Monthly AI spend against budget">
        <defs>
          <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9F26B" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#C9F26B" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {ticks.map((value) => (
          <g key={value}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(value)} y2={y(value)} stroke="#EDF1EC" strokeWidth="1" />
            <text x={PAD.left - 10} y={y(value) + 3.5} textAnchor="end" fontSize="10" fill="#8A968F">
              {value === 0 ? '0' : `${Math.round(value / 100) / 10}k`}
            </text>
          </g>
        ))}

        <path d={areaPath} fill="url(#spendFill)" />
        <path d={linePath} fill="none" stroke="#0B1512" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        <path d={budgetPath} fill="none" stroke="#0B1512" strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="5 5" />

        {trend.map((t, i) => (
          <g key={t.month}>
            <text x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#8A968F">
              {monthLabel(t.month)}
            </text>
            <circle cx={x(i)} cy={y(t.spend)} r={hover === i ? 5 : 3.5} fill="#0B1512" stroke="#fff" strokeWidth="2" />
            <rect
              x={x(i) - innerW / (trend.length * 2)}
              y={PAD.top}
              width={innerW / (trend.length - 1)}
              height={innerH}
              fill="transparent"
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            />
          </g>
        ))}
      </svg>

      {point && (
        <div
          className="pointer-events-none absolute z-10 rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lift"
          style={{
            left: `${(x(hover) / W) * 100}%`,
            top: `${(y(point.spend) / H) * 100}%`,
            transform: 'translate(-50%, -115%)',
          }}
        >
          <p className="font-semibold">{monthLabel(point.month)}</p>
          <p className="num mt-1 text-ink-muted">
            Spend <span className="font-semibold text-ink">{money(point.spend)}</span>
          </p>
          <p className="num text-ink-muted">
            Budget <span className="font-semibold text-ink">{money(point.budget)}</span>
          </p>
        </div>
      )}

      <div className="mt-2 flex items-center gap-5 text-[11px] text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ink" /> Actual spend
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-ink/35" /> Budget
        </span>
      </div>
    </div>
  );
}
