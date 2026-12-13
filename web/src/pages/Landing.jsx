import { Link } from 'react-router-dom';
import { ArrowRight, BellRing, LineChart, SlidersHorizontal, Sparkles } from 'lucide-react';
import Brand from '../components/Brand.jsx';
import Badge from '../components/Badge.jsx';

const FEATURES = [
  {
    icon: SlidersHorizontal,
    title: 'Your thresholds, not ours',
    body: 'Set the utilisation and value-score cut-offs that match how your team works — a cautious finance lead and a solo freelancer can run different rules.',
  },
  {
    icon: BellRing,
    title: 'Flags you can act on',
    body: 'Every subscription is scored against your thresholds and turned into a cancel, downgrade, seat-reclaim or review action with a monthly saving attached.',
  },
  {
    icon: LineChart,
    title: 'Savings tracked over time',
    body: 'Log a check-in whenever usage changes. Watch spend, utilisation and identified savings move as you act on the recommendations.',
  },
];

const STEPS = [
  { title: 'Create a test account', body: 'Individual or business — just a name, email and password.' },
  { title: 'Enter your AI and SaaS stack', body: 'Tool, plan, seats, monthly cost and how much of it you actually use.' },
  { title: 'See what each tool returns', body: 'Value scores, savings actions and a running history of your cost savings.' },
];

const EXAMPLE = [
  { kind: 'Cancel', tone: 'critical', title: 'ChatGPT', meta: '18% of credits used', saving: 420 },
  { kind: 'Downgrade', tone: 'warning', title: 'Notion AI', meta: '34% utilisation', saving: 38 },
  { kind: 'Reclaim seats', tone: 'warning', title: 'Microsoft 365 Copilot', meta: '2 of 6 seats idle', saving: 64 },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-canvas">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Brand light />
        <nav className="flex items-center gap-2">
          <Link to="/demo" className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink sm:block">
            Sample portfolio
          </Link>
          <Link to="/signin" className="rounded-full border border-line bg-white px-3.5 py-2 text-sm font-semibold hover:bg-white/70">
            Sign in
          </Link>
          <Link to="/signup" className="btn-primary px-3.5 py-2 text-sm">
            Create account
          </Link>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-16 pt-8 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pt-14">
          <div>
            <span className="chip border border-line bg-white text-ink-muted">
              <Sparkles size={12} /> AI subscription oversight
            </span>
            <h1 className="mt-5 text-[36px] font-semibold leading-[1.05] sm:text-[46px]">
              Every AI tool, priced by the value it actually returns.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-ink-muted">
              Map your AI and SaaS subscriptions, enter what they cost and how much you really use them,
              and see which ones to cancel, downgrade or trim — with your own thresholds and a running
              history of the savings you’ve unlocked.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/signup" className="btn-accent px-5 py-2.5 text-sm">
                Create your test account <ArrowRight size={16} />
              </Link>
              <Link to="/demo" className="btn-ghost px-5 py-2.5 text-sm">
                Explore the sample portfolio
              </Link>
            </div>
            <p className="mt-4 text-xs text-ink-muted">
              No payment details. Test accounts are stored locally in this prototype.
            </p>
          </div>

          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="label">Example workspace</p>
                <p className="mt-1 text-sm font-semibold">What you’d see after entering your stack</p>
              </div>
              <Badge tone="neutral">Preview</Badge>
            </div>

            <ul className="mt-4 divide-y divide-line">
              {EXAMPLE.map((row) => (
                <li key={row.title} className="flex items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={row.tone}>{row.kind}</Badge>
                      <p className="truncate text-sm font-semibold">{row.title}</p>
                    </div>
                    <p className="mt-1 text-[11px] text-ink-muted">{row.meta}</p>
                  </div>
                  <p className="num shrink-0 text-sm font-semibold text-moss">
                    +${row.saving}
                    <span className="text-[11px] font-medium text-ink-muted">/mo</span>
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-ink px-4 py-3 text-white">
              <div>
                <p className="text-[11px] uppercase tracking-[0.08em] text-white/50">Identified savings</p>
                <p className="num mt-1 text-xl font-semibold">
                  $522<span className="text-xs font-medium text-white/50">/mo</span>
                </p>
              </div>
              <p className="text-right text-[11px] leading-relaxed text-white/55">
                11 tools · $2,180 committed
                <br />
                $6,264 a year
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="card p-5">
                <div className="grid h-9 w-9 place-items-center rounded-xl bg-lime-soft text-ink">
                  <feature.icon size={17} />
                </div>
                <h2 className="mt-4 text-sm font-semibold">{feature.title}</h2>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">{feature.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
          <div className="card overflow-hidden">
            <div className="grid gap-0 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <div key={step.title} className={`p-6 ${index > 0 ? 'border-t border-line md:border-l md:border-t-0' : ''}`}>
                  <span className="num grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold text-lime">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-sm font-semibold">{step.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-ink-muted">{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-ink px-6 py-7 text-white sm:px-8">
            <div>
              <h2 className="text-xl font-semibold">Find the subscriptions you’re paying for but not using.</h2>
              <p className="mt-1.5 max-w-xl text-sm text-white/60">
                Sign up, enter your stack, and get a ranked list of savings in a couple of minutes.
              </p>
            </div>
            <Link to="/signup" className="btn-accent px-5 py-2.5 text-sm">
              Start with a test account <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-xs text-ink-muted sm:px-8">
          <p>Oversight AI — prototype for AI subscription cost oversight.</p>
          <div className="flex items-center gap-4">
            <Link to="/demo" className="hover:text-ink">Sample portfolio</Link>
            <Link to="/signin" className="hover:text-ink">Sign in</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
