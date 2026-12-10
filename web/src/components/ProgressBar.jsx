const TONES = {
  moss: 'bg-moss',
  amber: 'bg-amber',
  rose: 'bg-rose',
  ink: 'bg-ink',
};

export function utilisationTone(value) {
  if (value < 0.3) return 'rose';
  if (value < 0.5) return 'amber';
  return 'moss';
}

export default function ProgressBar({ value, tone = 'moss', className = '' }) {
  return (
    <div className={`h-1.5 w-full overflow-hidden rounded-full bg-canvas ${className}`}>
      <div
        className={`h-full rounded-full ${TONES[tone] || TONES.moss}`}
        style={{ width: `${Math.min(100, Math.max(3, value * 100))}%` }}
      />
    </div>
  );
}
