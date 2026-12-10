export default function KpiCard({ label, value, suffix, hint, tone = 'default', progress, icon: Icon }) {
  const accent = tone === 'accent';
  return (
    <div className={`card p-5 ${accent ? 'border-ink bg-ink text-white' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <p className={`label ${accent ? 'text-white/50' : ''}`}>{label}</p>
        {Icon && <Icon size={16} className={accent ? 'text-lime' : 'text-ink-muted'} />}
      </div>
      <p className="num mt-3 flex items-baseline gap-1 text-[28px] font-semibold leading-none">
        {value}
        {suffix && <span className={`text-sm font-medium ${accent ? 'text-white/50' : 'text-ink-muted'}`}>{suffix}</span>}
      </p>
      {hint && <p className={`mt-2 text-xs ${accent ? 'text-white/55' : 'text-ink-muted'}`}>{hint}</p>}
      {typeof progress === 'number' && (
        <div className={`mt-4 h-1.5 overflow-hidden rounded-full ${accent ? 'bg-white/15' : 'bg-canvas'}`}>
          <div
            className={`h-full rounded-full ${progress >= 0.95 ? 'bg-rose' : progress >= 0.85 ? 'bg-amber' : 'bg-lime'}`}
            style={{ width: `${Math.min(100, Math.max(2, progress * 100))}%` }}
          />
        </div>
      )}
    </div>
  );
}
