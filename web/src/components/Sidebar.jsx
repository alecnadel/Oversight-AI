import { Link, NavLink } from 'react-router-dom';
import {
  Bell,
  Building2,
  CheckCheck,
  Layers,
  LayoutDashboard,
  Users,
} from 'lucide-react';
import Brand from './Brand.jsx';
import { useAuth } from '../lib/auth.jsx';
import { initials } from '../lib/format.js';

const NAV = [
  { to: '/demo', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/subscriptions', label: 'Subscriptions', icon: Layers },
  { to: '/seats', label: 'Seats', icon: Users },
  { to: '/alerts', label: 'Alerts', icon: Bell, badge: 'alerts' },
  { to: '/approvals', label: 'Approvals', icon: CheckCheck, badge: 'approvals' },
  { to: '/clients', label: 'Clients', icon: Building2 },
];

export default function Sidebar({ counts }) {
  const { user, signout } = useAuth();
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
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">Sample portfolio</p>
          <p className="mt-1.5 text-xs leading-relaxed text-white/55">
            Four seeded SME clients showing the full oversight model. Create an account to analyse your own stack.
          </p>
        </div>

        {user ? (
          <div className="mt-4 border-t border-white/10 pt-4">
            <div className="flex items-center gap-2.5">
              <div className="grid h-8 w-8 place-items-center rounded-full bg-lime text-[11px] font-bold text-ink">
                {initials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-white">{user.name}</p>
                <p className="truncate text-[11px] text-white/45">
                  {user.company || (user.accountType === 'business' ? 'Business' : 'Individual')}
                </p>
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <Link
                to="/workspace"
                className="flex-1 rounded-full bg-white/10 px-3 py-1.5 text-center text-[11px] font-semibold text-white hover:bg-white/15"
              >
                My workspace
              </Link>
              <button
                type="button"
                onClick={signout}
                className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/70 hover:text-white"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 border-t border-white/10 pt-4">
            <p className="text-[11px] text-white/45">You’re viewing the sample portfolio</p>
            <div className="mt-2 flex gap-2">
              <Link
                to="/signup"
                className="flex-1 rounded-full bg-lime px-3 py-1.5 text-center text-[11px] font-semibold text-ink"
              >
                Create account
              </Link>
              <Link
                to="/signin"
                className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white/70 hover:text-white"
              >
                Sign in
              </Link>
            </div>
          </div>
        )}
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
          {user ? (
            <Link to="/workspace" className="flex shrink-0 items-center gap-1.5 rounded-full bg-lime px-3 py-1.5 text-xs font-semibold text-ink">
              My workspace
            </Link>
          ) : (
            <Link to="/signup" className="flex shrink-0 items-center gap-1.5 rounded-full bg-lime px-3 py-1.5 text-xs font-semibold text-ink">
              Create account
            </Link>
          )}
        </nav>
      </div>
    </>
  );
}
