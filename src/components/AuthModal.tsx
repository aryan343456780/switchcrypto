import React, { useState } from 'react';
import { Lock, Mail, ShieldCheck, Sparkles, X } from 'lucide-react';

interface AuthModalProps {
  mode: 'signin' | 'signup' | null;
  onClose: () => void;
  onSuccess: (email: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ mode, onClose, onSuccess }) => {
  const [tab, setTab] = useState<'signin' | 'signup'>(mode || 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  React.useEffect(() => {
    if (mode) setTab(mode);
  }, [mode]);

  if (!mode) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    onSuccess(email.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#11101D] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-display text-xl font-bold text-[#04020D] dark:text-white">
              {tab === 'signin' ? 'Welcome back' : 'Create SwitchCrypto Account'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Fast verification • Save payout wallets & order history
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F1F2F8] dark:bg-white/[0.05] p-1 mb-5">
          <button
            type="button"
            onClick={() => setTab('signin')}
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
            onClick={() => setTab('signup')}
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
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-black/10 dark:border-white/12 bg-[#F7F8FC] dark:bg-white/[0.03] pl-10 pr-4 py-2.5 text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-2xl bg-[#5D5FEF] hover:bg-[#6E70FF] py-3 text-sm font-bold text-white shadow-lg shadow-[#5D5FEF]/30 transition-all cursor-pointer"
          >
            {tab === 'signin' ? 'Sign In' : 'Create Free Account'}
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
          <span className="text-[11px] text-slate-400">or</span>
          <div className="h-px flex-1 bg-black/10 dark:bg-white/10" />
        </div>

        <button
          type="button"
          onClick={() => {
            onSuccess('alex.trader@switchcrypto.demo');
            onClose();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#5D5FEF]/40 bg-[#5D5FEF]/10 py-2.5 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF] hover:bg-[#5D5FEF]/20 transition-colors cursor-pointer"
        >
          <Sparkles className="h-4 w-4" />
          1-Click Demo Verified Account
        </button>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          Protected by 256-bit TLS & 2FA Verification
        </div>
      </div>
    </div>
  );
};
