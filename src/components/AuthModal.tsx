import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck, X } from 'lucide-react';

interface AuthModalProps {
  mode: 'signin' | 'signup' | null;
  notice?: string;
  onClose: () => void;
  onGoogleSignIn: () => Promise<void>;
  onSuccess: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  mode,
  notice,
  onClose,
  onGoogleSignIn,
  onSuccess,
}) => {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (mode) {
      setError('');
      setBusy(false);
    }
  }, [mode]);

  if (!mode) return null;

  const handleGoogleClick = async () => {
    setError('');
    setBusy(true);
    try {
      await onGoogleSignIn();
      onSuccess();
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Google sign-in popup was closed. Please try again.');
      } else if (code === 'auth/operation-not-allowed') {
        setError('Google Sign-In is not enabled yet. Please contact support.');
      } else if (code === 'auth/unauthorized-domain') {
        setError('This domain is not authorized for Google Sign-In.');
      } else {
        setError(err?.message || 'Google Sign-In failed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#11101D] p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display text-xl font-bold text-[#04020D] dark:text-white">
              {mode === 'signup' ? 'Verify with Google' : 'Sign In to SwitchCrypto'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Verified Google accounts only • Track orders &amp; live P2P chat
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

        <div className="space-y-4">
          <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] p-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Real verified Gmail / Google identity (no fake emails)</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>1-click instant sign in — no password needed</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>Real-time P2P order history, payment proof &amp; support chat</span>
            </div>
          </div>

          {error && <p className="text-xs font-semibold text-rose-500">{error}</p>}

          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={busy}
            className="flex w-full items-center justify-center gap-3 rounded-2xl border border-black/15 dark:border-white/15 bg-white hover:bg-slate-50 dark:bg-white/[0.08] dark:hover:bg-white/[0.14] disabled:opacity-50 py-3.5 text-sm font-bold text-[#04020D] dark:text-white shadow-lg transition-all cursor-pointer"
          >
            <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.29A7.19 7.19 0 0 1 4.9 12c0-.8.14-1.57.38-2.29V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
              />
              <path
                fill="#EA4335"
                d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.23 0 12 0 7.31 0 3.25 2.69 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76z"
              />
            </svg>
            {busy ? 'Connecting to Google...' : 'Continue with Google'}
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
          Protected by 256-bit TLS &amp; Google OAuth Verification
        </div>
      </div>
    </div>
  );
};
