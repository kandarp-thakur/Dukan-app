import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, Eye, EyeOff } from 'lucide-react';

const DEMO_CREDENTIALS = {
  email: 'demo@dukan.app',
  password: 'Demo@12345',
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(() =>
    import.meta.env.DEV && import.meta.env.MODE !== 'test'
      ? DEMO_CREDENTIALS
      : { email: '', password: '' }
  );
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      if (err.response?.data?.message) {
        // The API answered with a reason (e.g. 401 "Invalid email or password").
        setError(err.response.data.message);
      } else if (err.response?.status === 405) {
        // 405 with no API message means a static host answered the POST — it
        // never reached Express (whose notFound handler returns 404 JSON). The
        // usual cause is a build without VITE_API_URL, so the bundle fell back
        // to the same-origin /api/v1 and hit the frontend host.
        setError(
          'Login failed: the request reached a static host, not the API (HTTP 405). ' +
          'VITE_API_URL is likely unset for this build — set it to your API base and redeploy. ' +
          'See docs/DEPLOYMENT.md.'
        );
      } else if (err.response) {
        setError(`Login failed (HTTP ${err.response.status}). Please try again.`);
      } else {
        // No response at all: the browser never received a reply. Keep in mind
        // the base URL printed below is the value inlined into this bundle, so
        // if it is a real https:// URL then VITE_API_URL is already correct and
        // is NOT the problem. The remaining causes, in order of likelihood:
        //   1. CORS. A JSON POST is not a "simple" request, so the browser sends
        //      an OPTIONS preflight first. If Render's CLIENT_URL does not
        //      byte-match this site's origin -- or is unset entirely, falling
        //      back to http://localhost:5173 -- the preflight is rejected and
        //      the POST is never even sent. That is the only in-app condition
        //      that yields "no reply" while GET /health (never preflighted)
        //      stays green. See server/src/app.js and docs/DEPLOYMENT.md.
        //   2. A genuinely down service.
        // NOT a sleeping backend: axios sets no default timeout, so a cold
        // start makes the request wait rather than fail here -- and if the host
        // gives up first it returns a 502, which carries a response and lands
        // in the branch above. Mentioning a sleep would send the operator to
        // wait instead of checking CLIENT_URL, which is where the fault is.
        const base = import.meta.env.VITE_API_URL || '/api/v1 (same origin)';
        if (base.startsWith('http')) {
          // `window.location.origin` IS the exact string the API has to allowlist.
          // Printing it removes the guesswork that has actually caused this outage:
          // an outdated Vercel hostname or an invisible trailing slash. The value
          // can be copied straight out of the message (or from the console).
          const origin = window.location.origin;
          setError(
            `Can't reach the API at ${base} — the request got no reply. This is almost ` +
            'always CORS: the browser sent an OPTIONS preflight and the API did not allow ' +
            `this site's origin (${origin}), so the login POST was never sent. On Render set ` +
            `CLIENT_URL to exactly ${origin} (no trailing slash) and redeploy — the deploy ` +
            'log names the blocked origin. See docs/DEPLOYMENT.md.'
          );
        } else {
          setError(
            `Can't reach the API at ${base}. VITE_API_URL was not set for this build, so the ` +
            'request went to the frontend host instead of the API. Set it to your API base ' +
            '(e.g. https://<api>.onrender.com/api/v1) and redeploy. See docs/DEPLOYMENT.md.'
          );
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center px-4 pb-16 pt-24">
      <div className="glass w-full max-w-md p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-btn-glow">
            <LogIn size={24} />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-primary">Welcome back</h1>
            <p className="text-sm text-gray-600">Sign in to your business account</p>
          </div>
        </div>
        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="glass-input mt-1"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="password" className="text-sm font-medium text-gray-700">
              Password
            </label>
            <div className="relative mt-1">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                className="glass-input pr-11"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-controls="password"
                aria-label={showPassword ? 'Hide' : 'Show'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-500 transition hover:bg-white/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-60">
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
          <button
            type="button"
            onClick={() => setForm(DEMO_CREDENTIALS)}
            className="btn-ghost w-full text-sm"
          >
            Fill Demo Credentials
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-600">
          New here?{' '}
          <Link to="/register" className="font-semibold text-primary">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
