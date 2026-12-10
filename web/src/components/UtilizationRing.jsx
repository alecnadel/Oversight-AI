import { pct } from '../lib/format.js';

export default function UtilizationRing({ value = 0, label = 'credit utilisation' }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const filled = circumference * Math.min(1, Math.max(0, value));

  return (
    <div className="relative h-[148px] w-[148px]">
      <svg viewBox="0 0 140 140" className="h-full w-full">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#EDF1EC" strokeWidth="13" />
        <g transform="rotate(-90 70 70)">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="#0B1512"
            strokeWidth="13"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${circumference}`}
          />
        </g>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="num text-[26px] font-semibold leading-none">{pct(value)}</p>
          <p className="mt-1 text-[11px] text-ink-muted">{label}</p>
        </div>
      </div>
    </div>
  );
}
