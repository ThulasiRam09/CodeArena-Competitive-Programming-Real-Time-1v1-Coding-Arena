import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { apiRequest, ApiError } from '../services/api';
import { loginSchema, registerSchema } from '../schemas/auth';
import { useAuthStore } from '../store/useAuthStore';
import type { AuthResponse } from '../types/domain';
import { ParticleUniverse } from '../graphics/components/ParticleUniverse';
import { ErrorBanner } from '../components/ui/StateViews';
import { ThemeToggle } from '../components/ThemeToggle';

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid login details.');
      return;
    }
    setSubmitting(true);
    try {
      const auth = await apiRequest<AuthResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setSession(auth);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="grid min-h-screen bg-jet text-softWhite lg:grid-cols-2">
      <div className="hero-cyber relative hidden overflow-hidden border-r border-edge p-12 lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden="true" className="hero-orb hero-orb-a" />
        <div aria-hidden="true" className="hero-orb hero-orb-b" />
        <ParticleUniverse className="opacity-55" />
        <Link to="/" className="relative z-10 font-display text-xl font-bold text-softWhite">
          Code<span className="text-cerulean-electric">Arena</span>
        </Link>
        <div className="relative z-10 max-w-md">
          <h2 className="font-display text-4xl font-bold uppercase leading-tight text-softWhite">
            COMPETE. CODE.{' '}
            <span className="text-gradient-animated">CONQUER.</span>
          </h2>
          <p className="mt-3 text-sm text-mutedGrey">
            Real-time 1v1 coding duels, isolated execution, rated contests, and persistent streaks.
          </p>
        </div>
        <div className="relative z-10 font-mono text-xs text-mutedGrey">
          // local-dev profile · isolated execution sandbox
        </div>
      </div>

      <div className="relative flex items-center justify-center bg-jet px-6 py-12">
        <div className="absolute right-6 top-6 flex items-center gap-2">
          <ThemeToggle />
          <Link
            to="/"
            aria-label="Close sign in"
            title="Close and return home"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-edge-strong bg-deep text-mutedGrey transition-colors hover:border-neonRose hover:text-softWhite"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>
        <div className="w-full max-w-md space-y-6">
          <div>
            <h1 className="font-display text-3xl font-bold text-softWhite">Sign in</h1>
            <p className="mt-1 text-sm text-mutedGrey">
              New to CodeArena?{' '}
              <Link to="/auth/register" className="font-medium text-cerulean-electric hover:text-neonRose-soft">
                Create an account
              </Link>
            </p>
          </div>

          {error && <ErrorBanner message={error} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-mutedGrey">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-mutedGrey">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
              {submitting ? 'Authenticating...' : 'Sign in'}
            </button>
          </form>

          <div className="surface-card space-y-2.5 p-4">
            <div className="font-mono text-[11px] text-mutedGrey">Seeded demo accounts (dev profile)</div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fillDemo('alex.chen@codearena.dev', 'ArenaDemo!2026')}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Use Alex
              </button>
              <button
                type="button"
                onClick={() => fillDemo('maya.patel@codearena.dev', 'ArenaDemo!2026')}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                Use Maya (Rival)
              </button>
              <button
                type="button"
                onClick={() => fillDemo('admin@codearena.dev', 'AdminDemo!2026')}
                className="btn-rose px-3 py-1.5 text-xs"
              >
                Use Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    preferredLanguage: 'java',
    experienceLevel: 'Intermediate',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const hasMinLength = form.password.length >= 8;
  const hasConfirmInput = form.confirmPassword.length > 0;
  const passwordsMatch = hasConfirmInput && form.password === form.confirmPassword;
  const canSubmit = hasMinLength && passwordsMatch && !submitting;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!hasMinLength) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your inputs.');
      return;
    }
    setSubmitting(true);
    try {
      const auth = await apiRequest<AuthResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(parsed.data),
      });
      setSession(auth);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to register right now.');
    } finally {
      setSubmitting(false);
    }
  };

  const set = (key: keyof typeof form, val: string) => setForm((p) => ({ ...p, [key]: val }));

  return (
    <div className="hero-cyber relative flex min-h-screen items-center justify-center px-4 py-12 text-softWhite">
      <div className="absolute right-6 top-6">
        <ThemeToggle />
      </div>
      <div className="cyber-gradient-frame w-full max-w-md shadow-cyber">
        <div className="cyber-frame-inner space-y-5 p-8">
          <div className="flex items-center justify-between gap-2">
            <Link to="/" className="font-mono text-xs font-medium text-cerulean-electric hover:text-neonRose-soft">
              ← CodeArena
            </Link>
            <Link
              to="/"
              aria-label="Close create account"
              title="Close and return home"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-edge-strong bg-jet text-mutedGrey transition-colors hover:border-neonRose hover:text-softWhite"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-softWhite">Create account</h1>
            <p className="mt-1 text-sm text-mutedGrey">
              Already registered?{' '}
              <Link to="/auth/login" className="font-medium text-cerulean-electric hover:text-neonRose-soft">
                Sign in
              </Link>
            </p>
          </div>

          {error && <ErrorBanner message={error} />}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedGrey">Username</label>
                <input
                  value={form.username}
                  onChange={(e) => set('username', e.target.value)}
                  placeholder="e.g. ram_codes"
                  autoComplete="username"
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedGrey">Full name</label>
                <input
                  value={form.fullName}
                  onChange={(e) => set('fullName', e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-mutedGrey">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => set('email', e.target.value)}
                placeholder="you@domain.com"
                autoComplete="email"
                className="input-field"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedGrey">Password</label>
                <div className="relative">
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => set('password', e.target.value)}
                    placeholder="Min 8 chars"
                    autoComplete="new-password"
                    className="input-field pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((v) => !v)}
                    aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mutedGrey hover:text-softWhite"
                  >
                    {showPasswords ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedGrey">Confirm password</label>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => set('confirmPassword', e.target.value)}
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  className="input-field"
                />
              </div>
            </div>

            {/* Live password validation feedback */}
            <div className="space-y-1 rounded-lg border border-edge bg-jet px-3 py-2 text-[11px]">
              <div className={`flex items-center gap-1.5 ${hasMinLength ? 'text-softWhite' : 'text-mutedGrey'}`}>
                {hasMinLength ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <X className="h-3.5 w-3.5" strokeWidth={2} />}
                <span>At least 8 characters ({form.password.length}/8)</span>
              </div>
              <div className={`flex items-center gap-1.5 ${
                !hasConfirmInput
                  ? 'text-mutedGrey'
                  : passwordsMatch
                    ? 'text-softWhite'
                    : 'text-cerulean-electric'
              }`}>
                {passwordsMatch ? <Check className="h-3.5 w-3.5" strokeWidth={2} /> : <X className="h-3.5 w-3.5" strokeWidth={2} />}
                <span>
                  {!hasConfirmInput
                    ? 'Confirm both passwords match'
                    : passwordsMatch
                      ? 'Passwords match'
                      : 'Passwords do not match'}
                </span>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedGrey">Preferred language</label>
                <select value={form.preferredLanguage} onChange={(e) => set('preferredLanguage', e.target.value)} className="input-field">
                  <option value="java">Java</option>
                  <option value="python">Python</option>
                  <option value="c">C</option>
                  <option value="cpp">C++</option>
                  <option value="javascript">JavaScript</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-mutedGrey">Experience</label>
                <select value={form.experienceLevel} onChange={(e) => set('experienceLevel', e.target.value)} className="input-field">
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
            </div>
            <button type="submit" disabled={!canSubmit} className="btn-primary mt-2 w-full py-2.5">
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
