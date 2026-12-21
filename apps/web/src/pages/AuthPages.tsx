import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleSignInButton } from '../components/auth/GoogleSignInButton';
import { TopNav } from '../components/layout/Layout';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Field';
import { Panel } from '../components/ui/Panel';
import { ApiClientError } from '../lib/api';
import { useAuth } from '../lib/auth-context';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const profile = await login(email.trim(), password);
      navigate(profile.targetRoleId ? '/app' : '/onboarding');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to sign in. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page-bg">
      <TopNav variant="light" />
      <main className="mx-auto flex max-w-md flex-col justify-center px-5 py-16">
        <Panel variant="raised" className="p-6 sm:p-8">
          <h1 className="font-display text-3xl font-medium text-ink-primary">Log in</h1>
          <p className="mt-2 font-body text-sm text-ink-secondary">
            Return to your evidence library, readiness snapshots, and action plan.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error ? (
              <div
                role="alert"
                className="rounded-md border border-status-error-border bg-status-error-bg px-3 py-2.5 text-sm text-status-error"
              >
                {error}
              </div>
            ) : null}
            <Input
              id="login-email"
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              id="login-password"
              label="Password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
              {submitting ? 'Logging in...' : 'Log in'}
            </Button>
          </form>

          <div className="mt-5">
            <GoogleSignInButton
              text="signin_with"
              onSuccess={(hasRole) => navigate(hasRole ? '/app' : '/onboarding')}
              onError={(msg) => setError(msg)}
            />
          </div>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            New here?{' '}
            <Link to="/signup" className="font-medium text-accent hover:underline">
              Create an account
            </Link>
          </p>
        </Panel>
      </main>
    </div>
  );
}

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signup(email.trim(), password, fullName.trim() || undefined);
      navigate('/onboarding');
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to create your account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-page-bg">
      <TopNav variant="light" />
      <main className="mx-auto flex max-w-md flex-col justify-center px-5 py-16">
        <Panel variant="raised" className="p-6 sm:p-8">
          <h1 className="font-display text-3xl font-medium text-ink-primary">Create account</h1>
          <p className="mt-2 font-body text-sm text-ink-secondary">
            Start building an evidence-based picture of your internship readiness.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error ? (
              <div
                role="alert"
                className="rounded-md border border-status-error-border bg-status-error-bg px-3 py-2.5 text-sm text-status-error"
              >
                {error}
              </div>
            ) : null}
            <Input
              id="signup-name"
              label="Full name"
              required
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <Input
              id="signup-email"
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Input
              id="signup-password"
              label="Password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              helperText="Use at least 8 characters."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" variant="accent" className="w-full" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <div className="mt-5">
            <GoogleSignInButton
              text="signup_with"
              onSuccess={(hasRole) => navigate(hasRole ? '/app' : '/onboarding')}
              onError={(msg) => setError(msg)}
            />
          </div>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-accent hover:underline">
              Log in
            </Link>
          </p>
        </Panel>
      </main>
    </div>
  );
}
