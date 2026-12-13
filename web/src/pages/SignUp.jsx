import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import Brand from '../components/Brand.jsx';

const INPUT =
  'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-lime-dark';

export default function SignUp() {
  const { signup, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', accountType: 'business', company: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) navigate('/workspace', { replace: true });
  }, [user, navigate]);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signup(form);
      navigate('/workspace', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-8 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:py-14">
        <div>
          <Brand light />
          <h1 className="mt-8 text-[30px] font-semibold leading-tight sm:text-[36px]">
            Create your test account.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-ink-muted">
            Tell us whether you’re tracking your own tools or a business’s, then add your AI and SaaS
            subscriptions. Everything is scored against thresholds you control.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-ink-muted">
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              A ranked savings list the moment your first tool is in.
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              Cancel, downgrade, seat-reclaim and review thresholds you set yourself.
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-moss" />
              Check-ins that show spend and savings moving over time.
            </li>
          </ul>
          <p className="mt-8 max-w-md rounded-xl border border-line bg-white p-3 text-[11px] leading-relaxed text-ink-muted">
            This is a prototype: accounts and workspace data are stored in the local demo database, not a
            production service. Use a throwaway password.
          </p>
        </div>

        <div className="card p-6 sm:p-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Sign up</h2>
            <Link to="/signin" className="text-xs font-semibold underline decoration-lime decoration-2 underline-offset-4">
              Already have an account?
            </Link>
          </div>

          <form className="mt-6 space-y-4" onSubmit={submit}>
            <label className="block">
              <span className="label">Your name</span>
              <input className={`mt-1.5 ${INPUT}`} name="name" value={form.name} onChange={set('name')} placeholder="Alex Morgan" autoComplete="name" />
            </label>

            <label className="block">
              <span className="label">Email</span>
              <input
                className={`mt-1.5 ${INPUT}`}
                type="email"
                name="email"
                value={form.email}
                onChange={set('email')}
                placeholder="you@company.co.nz"
                autoComplete="email"
              />
            </label>

            <label className="block">
              <span className="label">Password</span>
              <input
                className={`mt-1.5 ${INPUT}`}
                type="password"
                name="password"
                value={form.password}
                onChange={set('password')}
                placeholder="At least 8 characters"
                autoComplete="new-password"
              />
            </label>

            <fieldset>
              <legend className="label">I’m tracking</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[
                  { id: 'business', label: 'A business', hint: 'Team tools, seats and budgets' },
                  { id: 'individual', label: 'My own tools', hint: 'Personal AI subscriptions' },
                ].map((option) => (
                  <label
                    key={option.id}
                    className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                      form.accountType === option.id ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink/30'
                    }`}
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value={option.id}
                      checked={form.accountType === option.id}
                      onChange={set('accountType')}
                      className="sr-only"
                    />
                    <span className="block text-sm font-semibold">{option.label}</span>
                    <span className={`mt-0.5 block text-[11px] ${form.accountType === option.id ? 'text-white/55' : 'text-ink-muted'}`}>
                      {option.hint}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {form.accountType === 'business' && (
              <label className="block">
                <span className="label">Business name</span>
                <input className={`mt-1.5 ${INPUT}`} name="company" value={form.company} onChange={set('company')} placeholder="Harbour Legal" />
              </label>
            )}

            {error && (
              <p className="rounded-xl border border-rose/30 bg-rose-soft px-3.5 py-2.5 text-xs font-medium text-rose">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full py-2.5" disabled={busy}>
              {busy ? 'Creating your workspace…' : 'Create test account'}
            </button>
          </form>

          <p className="mt-4 text-center text-[11px] text-ink-muted">
            By continuing you agree this is a demo environment with sample-grade data protection.
          </p>
        </div>
      </div>
    </div>
  );
}
