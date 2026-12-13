import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function Brand({ to = '/', light = false, subtitle = 'AI credit oversight' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-lime text-ink">
        <Sparkles size={17} strokeWidth={2.4} />
      </div>
      <div>
        <p className={`text-sm font-semibold leading-tight ${light ? 'text-ink' : 'text-white'}`}>Oversight AI</p>
        <p className={`text-[11px] ${light ? 'text-ink-muted' : 'text-white/45'}`}>{subtitle}</p>
      </div>
    </Link>
  );
}
