'use client';

import {
  ArrowRight,
  AtSign,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  MessageCircle,
  ShieldCheck,
  UserRound,
  Zap,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { api, ApiError, getStoredToken, saveToken } from '@/lib/api';
import { cn, getErrorMessage } from '@/lib/utils';

type Mode = 'login' | 'register';

const FEATURES = [
  'Chat with everyone in one simple room',
  'Your messages are saved so you can catch up later',
  'Private accounts with secure sign-in',
];

const inputClass =
  'h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:focus:border-brand-400 dark:focus:ring-brand-500/20';

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('login');
  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getStoredToken()) router.replace('/');
  }, [router]);

  function switchMode(next: Mode): void {
    setMode(next);
    setError(null);
  }

  function useDemoAccount(): void {
    setMode('login');
    setIdentifier('ada@example.com');
    setPassword('password123');
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      const response =
        mode === 'login'
          ? await api.login({ identifier: identifier.trim(), password })
          : await api.register({
              email: email.trim(),
              username: username.trim().toLowerCase(),
              displayName: displayName.trim() || undefined,
              password,
            });

      saveToken(response.token);
      router.replace('/');
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : getErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-dvh bg-slate-50 dark:bg-chat-dark lg:grid-cols-[1.05fr_1fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-brand-600 via-brand-700 to-emerald-950 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.16),transparent_35%),radial-gradient(circle_at_80%_70%,rgba(255,255,255,0.12),transparent_30%)]" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur">
              <MessageCircle className="h-6 w-6" />
            </span>
            <div>
              <p className="text-lg font-bold text-white">NextChat</p>
              <p className="text-xs text-emerald-100/80">A simple place to chat</p>
            </div>
          </div>

          <h1 className="mt-16 max-w-md text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl">
            Chat,
            <br />
            simply.
          </h1>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-emerald-50/85">
            Register, sign in, and start talking. Share messages in one simple room and catch up
            whenever you like.
          </p>

          <ul className="mt-8 space-y-3">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5 text-sm text-emerald-50/90">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-12 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
                Demo account
              </p>
              <p className="mt-1 font-mono text-sm text-white">ada@example.com</p>
              <p className="font-mono text-xs text-emerald-100/80">password123</p>
            </div>
            <button
              type="button"
              onClick={useDemoAccount}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-brand-700 shadow-sm transition hover:bg-emerald-50"
            >
              Use demo
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-emerald-100/70">
            Use the demo account above to look around, or create your own account any time.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div>
              <p className="font-bold text-slate-900 dark:text-slate-100">NextChat</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                A simple place to chat
              </p>
            </div>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'login'
              ? 'Sign in to join the conversation.'
              : 'It takes less than a minute to get started.'}
          </p>

          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5">
            {(['login', 'register'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => switchMode(value)}
                className={cn(
                  'rounded-lg py-2 text-sm font-semibold transition',
                  mode === value
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-white/10 dark:text-white'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200',
                )}
              >
                {value === 'login' ? 'Sign in' : 'Sign up'}
              </button>
            ))}
          </div>

          <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
            {mode === 'login' ? (
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Email or username
                </span>
                <span className="relative block">
                  <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    placeholder="ada@example.com"
                    autoComplete="username"
                    required
                    className={inputClass}
                  />
                </span>
              </label>
            ) : (
              <>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Email
                  </span>
                  <span className="relative block">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                      className={inputClass}
                    />
                  </span>
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Username
                    </span>
                    <span className="relative block">
                      <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={username}
                        onChange={(event) => setUsername(event.target.value.toLowerCase())}
                        placeholder="ada"
                        autoComplete="username"
                        pattern="[a-z0-9_.]+"
                        minLength={3}
                        required
                        className={inputClass}
                      />
                    </span>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Display name
                    </span>
                    <span className="relative block">
                      <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={displayName}
                        onChange={(event) => setDisplayName(event.target.value)}
                        placeholder="Ada Lovelace"
                        autoComplete="name"
                        className={inputClass}
                      />
                    </span>
                  </label>
                </div>
              </>
            )}

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Password
              </span>
              <span className="relative block">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  minLength={mode === 'register' ? 8 : 1}
                  required
                  className={cn(inputClass, 'pr-10')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
            </label>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-600 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-500 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
              {mode === 'login' ? 'Sign in to NextChat' : 'Create account'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Your account details are kept private and secure
          </div>

          <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-400">
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
              className="font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              {mode === 'login' ? 'Create one' : 'Sign in'}
            </button>
          </p>

          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4 lg:hidden dark:border-white/10 dark:bg-white/5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">Demo account</p>
            <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
              ada@example.com / password123
            </p>
            <button
              type="button"
              onClick={useDemoAccount}
              className="mt-2 text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
            >
              Fill demo credentials
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
