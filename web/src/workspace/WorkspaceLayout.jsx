import { Navigate, NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, Layers, LogOut, SlidersHorizontal, TrendingUp } from 'lucide-react';
import Brand from '../components/Brand.jsx';
import { useAuth } from '../lib/auth.jsx';
import { initials } from '../lib/format.js';

const NAV = [
  { to: '/workspace', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/workspace/subscriptions', label: 'Subscriptions', icon: Layers },
  { to: '/workspace/settings', label: 'Thresholds', icon: SlidersHorizontal },
  { to: '/workspace/analysis', label: 'Analysis', icon: TrendingUp },
];

export default function WorkspaceLayout() {
  const { user, signout } = useAuth();

  if (user === undefined) {
    return <div className="grid min-h-screen place-items-center text-sm text-ink-muted">Loading your workspace…</div>;
  }
  if (!user) return <Navigate to="/" replace />;

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[252px] flex-col bg-ink px-4 py-5 lg:flex">
        <div className="px-2">
          <Brand to="/workspace" subtitle="Your workspace" />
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
                  <item.icon size={17} className={isActive ? 'text-lime' : 'text-white/45 group-hover:text-white/75'} />
                  <span className="flex-1">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <NavLink
          to="/demo"
          className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-xs leading-relaxed text-white/55 hover:text-white/75"
        >
          <span className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-white/45">
            Sample portfolio
          </span>
          See the seeded four-client demo →
        </NavLink>

        <div className="mt-4 border-t border-white/10 pt-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-lime text-[11px] font-bold text-ink">
              {initials(user.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-white">{user.name}</p>
              <p className="truncate text-[11px] text-white/45">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={signout}
              title="Sign out"
              className="rounded-full border border-white/15 p-1.5 text-white/60 hover:text-white"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:hidden">
        <div className="flex items-center justify-between bg-ink px-4 pb-3 pt-4">
          <Brand to="/workspace" subtitle="Your workspace" />
          <button type="button" onClick={signout} className="rounded-full border border-white/15 p-1.5 text-white/70">
            <LogOut size={14} />
          </button>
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

      <div className="lg:pl-[252px]">
        <div className="border-b border-line bg-canvas/85 px-4 py-3 backdrop-blur sm:px-6 lg:sticky lg:top-0 lg:z-30 lg:px-10">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-ink-muted">
              {user.company || user.name} · {user.accountType === 'business' ? 'Business workspace' : 'Individual workspace'}
            </p>
            <span className="chip border border-line bg-white text-ink-muted">Test account</span>
          </div>
        </div>
        <main className="mx-auto w-full max-w-[1200px] px-4 pb-20 pt-6 sm:px-6 lg:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
