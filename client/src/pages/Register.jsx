import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserPlus, Eye, EyeOff } from 'lucide-react';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ businessName: '', name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      const message = err.response?.data?.message || 'Registration failed. Is the server running?';
      const details = err.response?.data?.errors?.length ? ` (${err.response.data.errors.join(', ')})` : '';
      setError(message + details);
    } finally {
      setSubmitting(false);
    }
  };

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  return (
    <div className="flex items-center justify-center px-4 pb-16 pt-24">
      <div className="glass w-full max-w-md p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-btn-glow">
            <UserPlus size={24} />
          </span>
          <div>
            <h1 className="text-2xl font-bold text-primary">Create your account</h1>
            <p className="text-sm text-gray-600">Set up your business in under a minute</p>
          </div>
        </div>
        {error && (
          <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="businessName" className="text-sm font-medium text-gray-700">
              Business name
            </label>
            <input id="businessName" type="text" required autoComplete="organization" className="glass-input mt-1"
              value={form.businessName} onChange={set('businessName')} />
          </div>
          <div>
            <label htmlFor="name" className="text-sm font-medium text-gray-700">
              Your name
            </label>
            <input id="name" type="text" required autoComplete="name" className="glass-input mt-1"
              value={form.name} onChange={set('name')} />
          </div>
          <div>
            <label htmlFor="reg-email" className="text-sm font-medium text-gray-700">
              Email
            </label>
            <input id="reg-email" type="email" required autoComplete="email" className="glass-input mt-1"
              value={form.email} onChange={set('email')} />
          </div>
          <div>
            <label htmlFor="reg-password" className="text-sm font-medium text-gray-700">
              Password
            </label>
            <div className="relative mt-1">
              <input id="reg-password" type={showPassword ? 'text' : 'password'} required minLength={8}
                autoComplete="new-password" className="glass-input pr-11"
                value={form.password} onChange={set('password')} />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-pressed={showPassword}
                aria-controls="reg-password"
                aria-label={showPassword ? 'Hide' : 'Show'}
                title={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-gray-500 transition hover:bg-white/60 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500">Minimum 8 characters</p>
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full disabled:opacity-60">
            {submitting ? 'Creating…' : 'Create account'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
