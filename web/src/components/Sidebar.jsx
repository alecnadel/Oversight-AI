import { NavLink } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckCheck,
  Layers,
  LayoutDashboard,
  Sparkles,
  Users,
} from 'lucide-react';

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/subscriptions', label: 'Subscriptions', icon: Layers },
  { to: '/seats', label: 'Seats', icon: Users },
  { to: '/alerts', label: 'Alerts', icon: Bell, badge: 'alerts' },
  { to: '/approvals', label: 'Approvals', icon: CheckCheck, badge: 'approvals' },
  { to: '/clients', label: 'Clients', icon: Building2 },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-lime text-ink">
        <Sparkles size={17} strokeWidth={2.4} />
      </div>
      <div>
        <p className="text-sm font-semibold leading-tight text-white">Oversight AI</p>
        <p className="text-[11px] text-white/45">AI credit oversight</p>
      </div>
    </div>
  );
}

export default function Sidebar({ counts }) {
  const badgeFor = (key) => (counts && counts[key] ? counts[key] : 0);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col bg-ink px-4 py-5 lg:flex">
        <div className="px-2">
          <Brand />
        </div>

        <nav className="mt-8 flex flex-1 flex-col gap-1">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isActive ? 'bg-white/10 font-semibold text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    size={17}
                    className={isActive ? 'text-lime' : 'text-white/45 group-hover:text-white/75'}
                  />
                  <span className="flex-1">{item.label}</span>
                  {item.badge && badgeFor(item.badge) > 0 && (
                    <span className="num rounded-full bg-lime px-1.5 py-0.5 text-[10px] font-bold text-ink">
                      {badgeFor(item.badge)}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">Prototype data</p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/55">
            Sample SME portfolio seeded locally so the cost-savings model is visible end to end.
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2.5 border-t border-white/10 pt-4">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-lime text-[11px] font-bold text-ink">
            AM
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-white">Alex Morgan</p>
            <p className="truncate text-[11px] text-white/45">Oversight lead</p>
          </div>
        </div>
      </aside>

      <div className="lg:hidden">
        <div className="bg-ink px-4 pb-3 pt-4">
          <Brand />
        </div>
        <nav className="flex gap-1 overflow-x-auto bg-ink px-3 pb-3">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive ? 'bg-lime text-ink' : 'bg-white/5 text-white/65'
                }`
              }
            >
              <item.icon size={13} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </>
  );
}
