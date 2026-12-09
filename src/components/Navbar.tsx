import React, { useState } from 'react';
import {
  ChevronDown,
  Clock,
  Globe,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export type ExchangeMode = 'buy' | 'sell' | 'swap';

interface NavbarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  activeMode: ExchangeMode;
  onSelectMode: (mode: ExchangeMode) => void;
  onOpenAuth: (tab: 'signin' | 'signup') => void;
  onOpenOrders: () => void;
  orderCount: number;
  userEmail: string | null;
  onLogout: () => void;
  language: string;
  onChangeLanguage: (lang: string) => void;
}

const LANGUAGES = [
  { code: 'EN', label: 'English' },
  { code: 'ES', label: 'Español' },
  { code: 'DE', label: 'Deutsch' },
  { code: 'FR', label: 'Français' },
  { code: 'HI', label: 'हिन्दी' },
];

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  onToggleTheme,
  activeMode,
  onSelectMode,
  onOpenAuth,
  onOpenOrders,
  orderCount,
  userEmail,
  onLogout,
  language,
  onChangeLanguage,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleModeNav = (mode: ExchangeMode) => {
    onSelectMode(mode);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 dark:border-white/[0.08] bg-white/85 dark:bg-[#04020D]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 group"
        >
          <BrandLogo size="md" />
        </a>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          <button
            onClick={() => handleModeNav('buy')}
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeMode === 'buy'
                ? 'text-[#5D5FEF] bg-[#5D5FEF]/10 dark:text-[#C5B5FF] dark:bg-[#5D5FEF]/20'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Buy Crypto
          </button>
          <button
            onClick={() => handleModeNav('sell')}
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeMode === 'sell'
                ? 'text-[#5D5FEF] bg-[#5D5FEF]/10 dark:text-[#C5B5FF] dark:bg-[#5D5FEF]/20'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Sell Crypto
          </button>
          <button
            onClick={() => handleModeNav('swap')}
            className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeMode === 'swap'
                ? 'text-[#5D5FEF] bg-[#5D5FEF]/10 dark:text-[#C5B5FF] dark:bg-[#5D5FEF]/20'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            Swap
          </button>
          <button
            onClick={() => scrollToSection('prices')}
            className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors cursor-pointer"
          >
            Prices
          </button>
          <button
            onClick={() => scrollToSection('converter')}
            className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors cursor-pointer"
          >
            Converter
          </button>
          <button
            onClick={() => scrollToSection('guides')}
            className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors cursor-pointer"
          >
            Guides
          </button>
          <button
            onClick={() => scrollToSection('faq')}
            className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white transition-colors cursor-pointer"
          >
            FAQ
          </button>
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Language Picker */}
          <div className="relative hidden sm:block">
            <button
              onClick={() => setLangOpen((o) => !o)}
              className="flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#5D5FEF]" />
              {language}
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>
            {langOpen && (
              <div
                onMouseLeave={() => setLangOpen(false)}
                className="absolute right-0 mt-2 w-36 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#131220] p-1.5 shadow-xl"
              >
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      onChangeLanguage(l.code);
                      setLangOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      language === l.code
                        ? 'bg-[#5D5FEF]/15 text-[#5D5FEF] dark:text-[#C5B5FF]'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    <span>{l.label}</span>
                    <span className="opacity-60">{l.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Theme Toggle */}
          <button
            onClick={onToggleTheme}
            aria-label="Toggle theme"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-[#5D5FEF]" />
            )}
          </button>

          {/* Orders History */}
          <button
            onClick={onOpenOrders}
            className="relative flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/10 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Clock className="h-3.5 w-3.5 text-[#5D5FEF]" />
            <span className="hidden md:inline">Orders</span>
            {orderCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#5D5FEF] px-1 text-[10px] font-bold text-white">
                {orderCount}
              </span>
            )}
          </button>

          {/* Auth Actions */}
          {userEmail ? (
            <div className="hidden sm:flex items-center gap-2 rounded-xl border border-[#5D5FEF]/30 bg-[#5D5FEF]/10 px-3 py-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span className="max-w-[120px] truncate text-xs font-semibold text-[#04020D] dark:text-white">
                {userEmail}
              </span>
              <button
                onClick={onLogout}
                className="ml-1 text-[11px] font-medium text-slate-500 hover:text-rose-500 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                onClick={() => onOpenAuth('signin')}
                className="rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <button
                onClick={() => onOpenAuth('signup')}
                className="rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#5D5FEF]/30 transition-all cursor-pointer"
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-black/10 dark:border-white/10 text-slate-700 dark:text-slate-200 cursor-pointer"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-black/5 dark:border-white/10 bg-white dark:bg-[#0B0A14] px-4 py-4 space-y-2">
          <div className="grid grid-cols-3 gap-2 pb-2">
            {(['buy', 'sell', 'swap'] as ExchangeMode[]).map((m) => (
              <button
                key={m}
                onClick={() => handleModeNav(m)}
                className={`rounded-xl py-2 text-xs font-semibold capitalize cursor-pointer ${
                  activeMode === m
                    ? 'bg-[#5D5FEF] text-white'
                    : 'bg-black/5 dark:bg-white/5 text-slate-700 dark:text-slate-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            onClick={() => scrollToSection('prices')}
            className="block w-full text-left rounded-xl px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            Market Prices
          </button>
          <button
            onClick={() => scrollToSection('converter')}
            className="block w-full text-left rounded-xl px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            Crypto Converter
          </button>
          <button
            onClick={() => scrollToSection('guides')}
            className="block w-full text-left rounded-xl px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            Guides & Resources
          </button>
          <button
            onClick={() => scrollToSection('faq')}
            className="block w-full text-left rounded-xl px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-black/5 dark:hover:bg-white/5"
          >
            FAQ
          </button>
          {userEmail ? (
            <div className="flex items-center justify-between rounded-xl border border-[#5D5FEF]/30 bg-[#5D5FEF]/10 px-3 py-2.5 mt-2">
              <span className="truncate text-xs font-semibold text-[#04020D] dark:text-white">
                {userEmail}
              </span>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="ml-2 text-xs font-semibold text-rose-500 cursor-pointer"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('signin');
                }}
                className="flex-1 rounded-xl border border-black/10 dark:border-white/15 py-2.5 text-sm font-semibold text-slate-800 dark:text-white"
              >
                <User className="inline h-4 w-4 mr-1.5" />
                Sign In
              </button>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('signup');
                }}
                className="flex-1 rounded-xl bg-[#5D5FEF] py-2.5 text-sm font-semibold text-white"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
