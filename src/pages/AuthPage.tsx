import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/api';
import { Link, useRouter } from '../lib/router';
import { Button } from '../components/ui/Primitives';

export function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { login, signup } = useAuth();
  const { navigate } = useRouter();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [renderedAt] = useState(() => Date.now());
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const nextErr: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErr.email = 'Enter a valid email address.';
    }
    if (mode === 'signup') {
      if (fullName.trim().length < 2) nextErr.fullName = 'Enter your full name.';
      if (phone.trim() && !/^[6-9]\d{9}$/.test(phone.trim())) {
        nextErr.phone = 'Enter a valid 10-digit Indian mobile number.';
      }
      if (password.length < 8) nextErr.password = 'Password must be at least 8 characters.';
    } else if (!password) {
      nextErr.password = 'Password is required.';
    }
    setFieldErrors(nextErr);
    if (Object.keys(nextErr).length > 0) return;

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        const isStaff = u.roles.some((r) =>
          ['super_admin', 'admin', 'crm_staff', 'order_manager'].includes(r)
        );
        navigate(isStaff ? '/admin' : '/account');
      } else {
        await signup({
          email,
          fullName,
          phone: phone || undefined,
          password,
          website: honeypot,
          formRenderedAt: renderedAt,
        } as Parameters<typeof signup>[0]);
        navigate('/account');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetMessage(null);
    try {
      const resp = await apiFetch<{ message: string; devResetToken?: string }>(
        '/api/auth/password-reset/request',
        { method: 'POST', bodyJson: { email } }
      );
      setResetMessage(
        resp.devResetToken
          ? `${resp.message} (Dev token: ${resp.devResetToken})`
          : resp.message
      );
    } catch (err) {
      setResetMessage(err instanceof Error ? err.message : 'Unable to send reset');
    }
  };

  return (
    <div className="bg-[#F7F7F7] min-h-[75vh] py-12 sm:py-16 flex justify-center">
      <div className="nk-wrap flex justify-center">
      <div className="w-full max-w-md p-6 sm:p-8 rounded-xl border border-[#E5E5E5] bg-white shadow-xs space-y-6">
        <div className="flex items-center justify-between">
          <img
            src="/images/nutrikart-logo.png"
            alt="NutriKart Logo"
            loading="eager"
            width={130}
            height={30}
            className="h-7 w-auto object-contain"
          />
          <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#EAF4F0] text-[#1E604A]">
            Customer Access
          </span>
        </div>
        <div>
          <h1 className="text-2xl font-display font-bold text-[#111111]">
            {resetMode
              ? 'Reset Password'
              : mode === 'login'
              ? 'Sign in to NutriKart'
              : 'Create Customer Account'}
          </h1>
          <p className="text-sm text-[#525860] mt-1">
            {mode === 'signup'
              ? 'Manage saved addresses, wishlist, and order tracking.'
              : 'Access your orders, saved addresses, and account profile.'}
          </p>
        </div>

        {resetMode ? (
          <form onSubmit={handlePasswordReset} className="space-y-4">
            <input
              required
              type="email"
              placeholder="Account email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3.5 text-sm border border-black/15 rounded-xl focus:outline-none focus:border-[#111315]"
            />
            <Button type="submit" className="w-full">
              Request Reset Token
            </Button>
            {resetMessage && <p className="text-xs text-[#111315]">{resetMessage}</p>}
            <button
              type="button"
              onClick={() => setResetMode(false)}
              className="text-xs underline font-semibold"
            >
              Back to Sign In
            </button>
          </form>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            <div className="sr-only" aria-hidden="true">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>
            {mode === 'signup' && (
              <>
                <div>
                  <input
                    required
                    type="text"
                    placeholder="Full Name"
                    aria-invalid={Boolean(fieldErrors.fullName)}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-black/15 rounded-xl focus:outline-none focus:border-[#111315]"
                  />
                  {fieldErrors.fullName && <p className="text-xs text-red-700 mt-1">{fieldErrors.fullName}</p>}
                </div>
                <div>
                  <input
                    type="tel"
                    placeholder="10-digit Mobile (optional)"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm border border-black/15 rounded-xl focus:outline-none focus:border-[#111315]"
                  />
                  {fieldErrors.phone && <p className="text-xs text-red-700 mt-1">{fieldErrors.phone}</p>}
                </div>
              </>
            )}
            <div>
              <input
                required
                type="email"
                placeholder="Email Address"
                aria-invalid={Boolean(fieldErrors.email)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-11 px-3.5 text-sm border border-black/15 rounded-xl focus:outline-none focus:border-[#111315]"
              />
              {fieldErrors.email && <p className="text-xs text-red-700 mt-1">{fieldErrors.email}</p>}
            </div>
            <div>
              <input
                required
                type="password"
                placeholder="Password (min 8 chars)"
                aria-invalid={Boolean(fieldErrors.password)}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full h-11 px-3.5 text-sm border border-black/15 rounded-xl focus:outline-none focus:border-[#111315]"
              />
              {fieldErrors.password && <p className="text-xs text-red-700 mt-1">{fieldErrors.password}</p>}
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}

            <Button type="submit" className="w-full" size="lg" disabled={submitting}>
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </Button>

            <div className="flex items-center justify-between text-xs pt-2">
              {mode === 'login' ? (
                <>
                  <Link to="/signup" className="font-semibold underline">
                    Create an account
                  </Link>
                  <button
                    type="button"
                    onClick={() => setResetMode(true)}
                    className="text-[#525860] hover:text-[#111315] underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </>
              ) : (
                <Link to="/login" className="font-semibold underline">
                  Already have an account? Sign in
                </Link>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
    </div>
  );
}
