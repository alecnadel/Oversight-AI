import { money } from '../lib/format.js';

const W = 720;
const H = 230;
const PAD = { top: 18, right: 16, bottom: 34, left: 56 };

const dayLabel = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short' });

export default function CheckinTrend({ checkins }) {
  if (!checkins || checkins.length < 2) {
    return <p className="py-10 text-center text-sm text-ink-muted">Log a second check-in to see the trend.</p>;
  }

  const max = Math.max(...checkins.map((entry) => Math.max(entry.spend, entry.savings))) * 1.2 || 1;
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (index) => PAD.left + (index * innerW) / (checkins.length - 1);
  const y = (value) => PAD.top + innerH - (value / max) * innerH;
  const line = (key) =>
    checkins.map((entry, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(entry[key]).toFixed(1)}`).join(' ');
  const labelEvery = Math.max(1, Math.ceil(checkins.length / 6));

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Monthly spend and identified savings per check-in">
        {[0, 0.5, 1].map((fraction) => {
          const value = fraction * max;
          return (
            <g key={fraction}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(value)} y2={y(value)} stroke="#EDF1EC" strokeWidth="1" />
              <text x={PAD.left - 10} y={y(value) + 3.5} textAnchor="end" fontSize="10" fill="#8A968F">
                {money(value)}
              </text>
            </g>
          );
        })}

        <path d={line('spend')} fill="none" stroke="#0B1512" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
        <path d={line('savings')} fill="none" stroke="#0E9F6E" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />

        {checkins.map((entry, index) => (
          <g key={entry.date}>
            <circle cx={x(index)} cy={y(entry.spend)} r="3.5" fill="#0B1512" stroke="#fff" strokeWidth="2">
              <title>{`${dayLabel(entry.date)} · spend ${money(entry.spend)}`}</title>
            </circle>
            <circle cx={x(index)} cy={y(entry.savings)} r="3.5" fill="#0E9F6E" stroke="#fff" strokeWidth="2">
              <title>{`${dayLabel(entry.date)} · savings ${money(entry.savings)}`}</title>
            </circle>
            {index % labelEvery === 0 && (
              <text x={x(index)} y={H - 8} textAnchor="middle" fontSize="10" fill="#8A968F">
                {dayLabel(entry.date)}
              </text>
            )}
          </g>
        ))}
      </svg>

      <div className="mt-2 flex flex-wrap items-center gap-5 text-[11px] text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ink" /> Monthly spend
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-moss" /> Identified savings
        </span>
      </div>
    </div>
  );
}
