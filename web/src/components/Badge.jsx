const TONES = {
  critical: 'bg-rose-soft text-rose',
  warning: 'bg-amber-soft text-amber',
  info: 'border border-line bg-canvas text-ink-muted',
  open: 'bg-lime-soft text-ink',
  acknowledged: 'bg-amber-soft text-amber',
  resolved: 'bg-moss-soft text-moss',
  pending: 'bg-lime-soft text-ink',
  approved: 'bg-moss-soft text-moss',
  declined: 'bg-rose-soft text-rose',
  idle: 'bg-amber-soft text-amber',
  active: 'bg-moss-soft text-moss',
  neutral: 'border border-line bg-white text-ink-muted',
};

export default function Badge({ tone = 'neutral', children, className = '' }) {
  return <span className={`chip ${TONES[tone] || TONES.neutral} ${className}`}>{children}</span>;
}
