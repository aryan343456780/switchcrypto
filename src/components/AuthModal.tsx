import React, { useEffect, useState } from 'react';
import { Lock, Mail, ShieldCheck, X } from 'lucide-react';

interface AuthModalProps {
  mode: 'signin' | 'signup' | null;
  notice?: string;
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<void>;
  onSignUp: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  mode,
  notice,
  onClose,
  onSignIn,
  onSignUp,
  onResetPassword,
  onSuccess,
}) => {
  const [tab, setTab] = useState<'signin' | 'signup'>(mode || 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (mode) {
      setTab(mode);
      setError('');
      setResetSent(false);
    }
  }, [mode]);

  if (!mode) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) return;
    setError('');
    setResetSent(false);
    setBusy(true);
    try {
      if (tab === 'signin') {
        await onSignIn(email, password);
      } else {
        await onSignUp(email, password);
      }
      setPassword('');
      onSuccess();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/email-already-in-use') {
        setError('This email is already registered. Please Sign In instead.');
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setError('Incorrect email or password. Please check and try again.');
      } else if (code === 'auth/weak-password') {
        setError('Password must be at least 6 characters.');
      } else {
        setError(err?.message || 'Authentication failed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async () => {
    setError('');
    setResetSent(false);
    if (!email.trim()) {
      setError('Enter your email address first to reset your password.');
      return;
    }
    try {
      await onResetPassword(email);
      setResetSent(true);
    } catch (err: any) {
      setError(err?.message || 'Unable to send reset email.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#11101D] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#04020D] dark:text-white">
              {tab === 'signin' ? 'Welcome back' : 'Create SwitchCrypto Account'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Secure account login • Track your orders & live chats
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {notice && (
          <div className="mb-4 rounded-2xl border border-[#5D5FEF]/30 bg-[#5D5FEF]/10 px-3.5 py-2.5 text-xs font-semibold text-[#5D5FEF] dark:text-[#C5B5FF]">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F1F2F8] dark:bg-white/[0.05] p-1 mb-5">
          <button
            type="button"
            onClick={() => {
              setTab('signin');
              setError('');
            }}
            className={`rounded-xl py-2 text-xs font-bold cursor-pointer ${
              tab === 'signin'
                ? 'bg-[#5D5FEF] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('signup');
              setError('');
            }}
            className={`rounded-xl py-2 text-xs font-bold cursor-pointer ${
              tab === 'signup'
                ? 'bg-[#5D5FEF] text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-2xl border border-black/10 dark:border-white/12 bg-[#F7F8FC] dark:bg-white/[0.03] pl-10 pr-4 py-2.5 text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Password
              </label>
              {tab === 'signin' && (
                <button
                  type="button"
                  onClick={handleForgot}
                  className="text-[11px] font-semibold text-[#5D5FEF] dark:text-[#C5B5FF] hover:underline cursor-pointer"
                >
                  Forgot Password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-2xl border border-black/10 dark:border-white/12 bg-[#F7F8FC] dark:bg-white/[0.03] pl-10 pr-4 py-2.5 text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}
          {resetSent && (
            <p className="text-xs font-semibold text-emerald-500">
              Password reset link sent to {email}!
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-2xl bg-[#5D5FEF] hover:bg-[#6E70FF] disabled:opacity-50 py-3 text-sm font-bold text-white shadow-lg shadow-[#5D5FEF]/30 transition-all cursor-pointer"
          >
            {busy
              ? 'Please wait...'
              : tab === 'signin'
              ? 'Sign In & Continue'
              : 'Create Account & Continue'}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          Protected by 256-bit TLS & Encrypted Session Security
        </div>
      </div>
    </div>
  );
};
