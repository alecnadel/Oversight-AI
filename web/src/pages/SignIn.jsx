import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth.jsx';
import Brand from '../components/Brand.jsx';

const INPUT =
  'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-lime-dark';

export default function SignIn() {
  const { signin, user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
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
      await signin(form);
      navigate('/workspace', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-canvas px-5 py-10">
      <div className="w-full max-w-md">
        <div className="flex justify-center">
          <Brand light />
        </div>
        <div className="card mt-8 p-6 sm:p-8">
          <h1 className="text-lg font-semibold">Welcome back</h1>
          <p className="mt-1 text-xs text-ink-muted">Sign in to your workspace to review your stack.</p>

          <form className="mt-6 space-y-4" onSubmit={submit}>
            <label className="block">
              <span className="label">Email</span>
              <input
                className={`mt-1.5 ${INPUT}`}
                type="email"
                name="email"
                value={form.email}
                onChange={set('email')}
                autoComplete="email"
                placeholder="you@company.co.nz"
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
                autoComplete="current-password"
                placeholder="Your password"
              />
            </label>

            {error && (
              <p className="rounded-xl border border-rose/30 bg-rose-soft px-3.5 py-2.5 text-xs font-medium text-rose">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full py-2.5" disabled={busy}>
              {busy ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-ink-muted">
            New here?{' '}
            <Link to="/signup" className="font-semibold underline decoration-lime decoration-2 underline-offset-4">
              Create a test account
            </Link>
          </p>
        </div>
        <p className="mt-5 text-center text-[11px] text-ink-muted">
          <Link to="/demo" className="hover:text-ink">
            Or browse the sample portfolio without an account
          </Link>
        </p>
      </div>
    </div>
  );
}
