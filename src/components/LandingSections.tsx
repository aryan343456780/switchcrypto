import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Globe2,
  Lock,
  ShieldCheck,
  Star,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import {
  FAQ_ITEMS,
  GUIDE_ARTICLES,
  type GuideArticle,
  TRUST_REVIEWS,
} from '../data/currencies';
import { BrandLogo } from './BrandLogo';
import type { ExchangeMode } from './Navbar';

export const HowItWorksSection: React.FC<{
  onStartExchange: (mode: ExchangeMode) => void;
}> = ({ onStartExchange }) => {
  const steps = [
    {
      num: '01',
      icon: Zap,
      title: 'Choose Currency & Amount',
      desc: 'Select Buy, Sell, or Swap, pick your fiat or crypto pair, and preview transparent rates with zero hidden markups.',
    },
    {
      num: '02',
      icon: Wallet,
      title: 'Enter Wallet Address',
      desc: 'Paste your personal hardware or mobile wallet address. Choose the exact blockchain network (BTC, ERC-20, TRC-20, SOL).',
    },
    {
      num: '03',
      icon: ShieldCheck,
      title: 'Pay & Receive in Minutes',
      desc: 'Complete 3D Secure card, Apple Pay, Google Pay, or SEPA Instant checkout and receive coins on-chain automatically.',
    },
  ];

  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block rounded-full bg-[#5D5FEF]/12 px-3.5 py-1 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF] mb-3">
            3 Simple Steps
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#04020D] dark:text-white">
            How SwitchCrypto Instant Exchange Works
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Designed for speed and simplicity — go from fiat to crypto in under 5 minutes without complex order books.
          </p>
        </div>

        <div className="relative grid md:grid-cols-3 gap-6">
          <div className="pointer-events-none hidden md:block absolute top-14 left-[16%] right-[16%] h-px bg-gradient-to-r from-[#5D5FEF]/40 via-[#8B7BFF]/40 to-[#10B981]/40" />
          {steps.map((st) => {
            const Icon = st.icon;
            return (
              <div
                key={st.num}
                className="group relative rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E0D18] p-7 transition-all hover:-translate-y-1 hover:border-[#5D5FEF]/50 hover:shadow-[0_18px_45px_-14px_rgba(93,95,239,0.28)]"
              >
                <div className="flex items-center justify-between mb-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5D5FEF]/12 text-[#5D5FEF] dark:text-[#C5B5FF]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className="font-mono-num text-3xl font-extrabold text-black/10 dark:text-white/10 group-hover:text-[#5D5FEF]/30 transition-colors">
                    {st.num}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#04020D] dark:text-white mb-2.5">
                  {st.title}
                </h3>
                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {st.desc}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 text-center">
          <button
            onClick={() => onStartExchange('buy')}
            className="inline-flex items-center gap-2 rounded-2xl bg-[#5D5FEF] hover:bg-[#6E70FF] px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-[#5D5FEF]/30 transition-all cursor-pointer"
          >
            Start Buying Crypto
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};

export const FeaturesAndReviewsSection: React.FC = () => {
  const features = [
    {
      icon: Zap,
      title: 'Lightning-Fast Settlement',
      desc: 'Automated liquidity routing delivers crypto straight to your wallet within 2–5 minutes.',
    },
    {
      icon: Lock,
      title: '3D Secure & PCI DSS',
      desc: 'Every card transaction is safeguarded with 3D Secure 2.0, tokenized processing, and encrypted transit.',
    },
    {
      icon: Globe2,
      title: '180+ Supported Countries',
      desc: 'Pay seamlessly in USD, EUR, GBP, INR, AED, and CAD using Visa, Mastercard, Apple Pay, Google Pay, or SEPA.',
    },
    {
      icon: ShieldCheck,
      title: 'Non-Custodial Architecture',
      desc: 'Your keys, your coins. We never hold customer balances in pooled exchange wallets.',
    },
  ];

  return (
    <section className="py-16 sm:py-24 border-t border-black/5 dark:border-white/[0.06]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-20">
        {/* Features Bento */}
        <div>
          <div className="max-w-2xl mb-10">
            <span className="inline-block rounded-full bg-[#5D5FEF]/12 px-3.5 py-1 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF] mb-3">
              Why SwitchCrypto
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#04020D] dark:text-white">
              Built for Fast, Compliant & Transparent Crypto Access
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E0D18] p-6 transition-all hover:-translate-y-1 hover:border-[#5D5FEF]/45 hover:shadow-[0_18px_45px_-14px_rgba(93,95,239,0.25)]"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#5D5FEF] to-[#8C7BFF] text-white shadow-md shadow-[#5D5FEF]/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#04020D] dark:text-white mb-2">
                    {f.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reviews */}
        <div>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <div className="flex items-center gap-0.5 text-emerald-500">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-emerald-500" />
                  ))}
                </div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Rated 4.8 / 5 on Trustpilot
                </span>
              </div>
              <h2 className="font-display text-3xl font-extrabold text-[#04020D] dark:text-white">
                Trusted by Thousands of Crypto Buyers
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {TRUST_REVIEWS.map((rev) => {
              const initials = rev.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2);
              return (
                <div
                  key={rev.name}
                  className="rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E0D18] p-6 flex flex-col justify-between transition-all hover:-translate-y-1 hover:border-[#5D5FEF]/40 hover:shadow-[0_18px_40px_-14px_rgba(93,95,239,0.2)]"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-0.5 text-emerald-500">
                        {[...Array(rev.rating)].map((_, i) => (
                          <Star key={i} className="h-4 w-4 fill-emerald-500" />
                        ))}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-500">
                        <CheckCircle2 className="h-3 w-3" /> Verified
                      </span>
                    </div>
                    <h4 className="font-display text-base font-bold text-[#04020D] dark:text-white mb-2">
                      {rev.title}
                    </h4>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      “{rev.text}”
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#5D5FEF] to-[#10B981] text-[11px] font-bold text-white">
                        {initials}
                      </span>
                      <div>
                        <div className="font-semibold text-[#04020D] dark:text-white">
                          {rev.name}
                        </div>
                        <div className="text-[11px] text-slate-400">{rev.location}</div>
                      </div>
                    </div>
                    <span className="text-[11px] text-slate-400">{rev.date}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export const GuidesAndFaqSection: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeGuide, setActiveGuide] = useState<GuideArticle | null>(null);

  return (
    <section className="py-16 sm:py-24 border-t border-black/5 dark:border-white/[0.06]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-24">
        {/* Guides */}
        <div id="guides">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5D5FEF]/12 px-3.5 py-1 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF] mb-3">
                <BookOpen className="h-3.5 w-3.5" />
                Crypto Knowledge Hub
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#04020D] dark:text-white">
                Guides & Tutorials
              </h2>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {GUIDE_ARTICLES.map((art) => (
              <article
                key={art.id}
                onClick={() => setActiveGuide(art)}
                className="group cursor-pointer rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E0D18] p-6 transition-all hover:-translate-y-1 hover:border-[#5D5FEF]/50"
              >
                <div className="flex items-center justify-between text-xs mb-4">
                  <span className="rounded-lg bg-[#5D5FEF]/12 px-2.5 py-1 font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                    {art.tag}
                  </span>
                  <span className="text-slate-400">{art.readTime}</span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#04020D] dark:text-white group-hover:text-[#5D5FEF] dark:group-hover:text-[#C5B5FF] transition-colors mb-2.5">
                  {art.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
                  {art.summary}
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                  Read Guide <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </article>
            ))}
          </div>
        </div>

        {/* FAQ */}
        <div id="faq" className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <span className="inline-block rounded-full bg-[#5D5FEF]/12 px-3.5 py-1 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF] mb-3">
              Got Questions?
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#04020D] dark:text-white">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E0D18] overflow-hidden"
                >
                  <button
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-display text-sm sm:text-base font-bold text-[#04020D] dark:text-white cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#5D5FEF] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 text-sm leading-relaxed text-slate-600 dark:text-slate-400 border-t border-black/5 dark:border-white/5 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Guide Modal */}
      {activeGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="w-full max-w-xl rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#11101D] p-6 sm:p-8 shadow-2xl max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <span className="rounded-lg bg-[#5D5FEF]/15 px-3 py-1 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                {activeGuide.tag} • {activeGuide.readTime}
              </span>
              <button
                onClick={() => setActiveGuide(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <h3 className="font-display text-2xl font-extrabold text-[#04020D] dark:text-white mb-4">
              {activeGuide.title}
            </h3>
            <div className="space-y-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {activeGuide.content.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

interface LegalDoc {
  id: 'terms' | 'privacy' | 'aml' | 'risk';
  title: string;
  updated: string;
  sections: { heading: string; body: string }[];
}

const LEGAL_DOCUMENTS: LegalDoc[] = [
  {
    id: 'terms',
    title: 'Terms of Use',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. Platform Scope & Non-Custodial Settlement',
        body: 'SwitchCrypto provides an instant fiat-to-crypto and P2P order matching interface. Purchased or swapped digital assets are dispatched directly to the external wallet address specified by the user upon payment verification.',
      },
      {
        heading: '2. Order Rates, Tier Pricing & Payment Proof',
        body: 'Exchange rates shown in the widget reflect live reference pricing and applicable volume tiers (such as UPI INR orders under and above ₹2,00,000). Users must complete payment from their own verified bank/UPI account and upload an authentic payment slip with UTR reference for settlement.',
      },
      {
        heading: '3. Wallet Accuracy & Finality',
        body: 'Blockchain transactions are irreversible. Users are solely responsible for verifying their receiving wallet address and selected network (e.g., TRC-20, ERC-20, Solana, Bitcoin) prior to order creation.',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy Policy',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'To process P2P orders and verify payments, SwitchCrypto collects order metadata, receiving wallet addresses, payment reference numbers (UTR), uploaded payment receipt screenshots, and order chat messages.',
      },
      {
        heading: '2. Security & Access Control',
        body: 'Order records and uploaded proofs are stored securely in encrypted Cloud Firestore with strict role-based security rules so each buyer can access only their own order history and Seller Desk chat.',
      },
      {
        heading: '3. Data Retention & User Requests',
        body: 'Transaction records are retained solely for order fulfillment, dispute resolution, and regulatory recordkeeping. We never sell personal payment details or wallet information to third parties.',
      },
    ],
  },
  {
    id: 'aml',
    title: 'AML / KYC Policy',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. Anti-Money Laundering Commitment',
        body: 'SwitchCrypto enforces strict Anti-Money Laundering (AML) and Counter-Terrorist Financing (CTF) controls. Third-party payments, mismatched sender accounts, or altered payment screenshots are strictly prohibited and rejected.',
      },
      {
        heading: '2. Payment Slip & Source Verification',
        body: 'Every P2P fiat transfer is manually reviewed against bank/UPI settlement confirmation and UTR reference before digital assets are released. High-value orders may require additional identity or source-of-funds verification.',
      },
      {
        heading: '3. Sanctions & Compliance Screening',
        body: 'Wallet addresses and transactions may be screened against applicable sanctions and fraud blacklists. Users are responsible for complying with local tax and Virtual Digital Asset (VDA) reporting laws in their jurisdiction.',
      },
    ],
  },
  {
    id: 'risk',
    title: 'Risk Disclosure',
    updated: 'Effective December 2026',
    sections: [
      {
        heading: '1. Market Volatility',
        body: 'Cryptocurrency prices can fluctuate rapidly. While SwitchCrypto locks indicative order rates during checkout, significant market volatility or delayed payment confirmation may require order repricing or cancellation.',
      },
      {
        heading: '2. Blockchain & Network Risks',
        body: 'Sending funds to an incompatible network (for example, sending TRC-20 USDT to an incompatible address) or entering an incorrect wallet address can result in permanent loss of funds.',
      },
      {
        heading: '3. Independent Financial Decision',
        body: 'Nothing on SwitchCrypto constitutes investment, financial, legal, or tax advice. Only transact amounts you understand and are comfortable holding in self-custody wallets.',
      },
    ],
  },
];

export const Footer: React.FC<{
  onSelectMode: (mode: ExchangeMode) => void;
}> = ({ onSelectMode }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [activeLegalId, setActiveLegalId] = useState<LegalDoc['id'] | null>(null);

  const activeLegalDoc =
    LEGAL_DOCUMENTS.find((d) => d.id === activeLegalId) || null;

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer className="border-t border-black/8 dark:border-white/10 bg-white dark:bg-[#070611] pt-16 pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-12 border-b border-black/8 dark:border-white/10">
          <div className="col-span-2">
            <div className="mb-4">
              <BrandLogo size="sm" />
            </div>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 max-w-xs mb-4">
              Fast, compliant, non-custodial fiat-to-crypto gateway and instant coin swap platform powered by multi-rail card & bank settlements.
            </p>
            <form onSubmit={handleSubscribe} className="flex max-w-xs gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Market updates email..."
                className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.04] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-[#5D5FEF] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
              >
                Join
              </button>
            </form>
            {subscribed && (
              <div className="mt-2 flex items-center gap-1 text-xs text-emerald-500">
                <CheckCircle2 className="h-3.5 w-3.5" /> Subscribed to weekly market digests!
              </div>
            )}
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#04020D] dark:text-white mb-3">
              Exchange
            </h4>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li>
                <button
                  onClick={() => {
                    onSelectMode('buy');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#5D5FEF] cursor-pointer"
                >
                  Buy Crypto
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onSelectMode('sell');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#5D5FEF] cursor-pointer"
                >
                  Sell Crypto
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onSelectMode('swap');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-[#5D5FEF] cursor-pointer"
                >
                  Instant Swap
                </button>
              </li>
              <li>
                <a href="#prices" className="hover:text-[#5D5FEF]">
                  Live Prices
                </a>
              </li>
              <li>
                <a href="#converter" className="hover:text-[#5D5FEF]">
                  Crypto Converter
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#04020D] dark:text-white mb-3">
              Resources
            </h4>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li>
                <a href="#guides" className="hover:text-[#5D5FEF]">
                  Crypto Guides
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-[#5D5FEF]">
                  Help & FAQ
                </a>
              </li>
              <li>
                <a href="#prices" className="hover:text-[#5D5FEF]">
                  Supported Coins
                </a>
              </li>
              <li>
                <a href="#converter" className="hover:text-[#5D5FEF]">
                  Fee Schedule
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[#04020D] dark:text-white mb-3">
              Compliance & Legal
            </h4>
            <ul className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
              {LEGAL_DOCUMENTS.map((doc) => (
                <li key={doc.id}>
                  <button
                    type="button"
                    onClick={() => setActiveLegalId(doc.id)}
                    className="hover:text-[#5D5FEF] dark:hover:text-[#C5B5FF] transition-colors cursor-pointer text-left"
                  >
                    {doc.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <p>
            © {new Date().getFullYear()} SwitchCrypto. Instant fiat-to-crypto P2P exchange & swap platform.
          </p>
          <div className="flex items-center gap-3">
            <span className="rounded-md border border-black/10 dark:border-white/10 px-2 py-0.5 font-semibold">
              VISA
            </span>
            <span className="rounded-md border border-black/10 dark:border-white/10 px-2 py-0.5 font-semibold">
              Mastercard
            </span>
            <span className="rounded-md border border-black/10 dark:border-white/10 px-2 py-0.5 font-semibold">
              UPI
            </span>
            <span className="rounded-md border border-black/10 dark:border-white/10 px-2 py-0.5 font-semibold">
              SEPA
            </span>
            <span className="rounded-md border border-black/10 dark:border-white/10 px-2 py-0.5 font-semibold">
              Apple Pay
            </span>
          </div>
        </div>
      </div>

      {/* Legal & Compliance Modal */}
      {activeLegalDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-2xl rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#11101D] p-6 sm:p-8 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-black/8 dark:border-white/10">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5D5FEF] dark:text-[#C5B5FF]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Compliance & Legal • {activeLegalDoc.updated}
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#04020D] dark:text-white mt-0.5">
                  {activeLegalDoc.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveLegalId(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close legal modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 py-3 border-b border-black/5 dark:border-white/5">
              {LEGAL_DOCUMENTS.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setActiveLegalId(doc.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    doc.id === activeLegalDoc.id
                      ? 'bg-[#5D5FEF] text-white'
                      : 'bg-black/5 dark:bg-white/[0.05] text-slate-600 dark:text-slate-300 hover:text-[#5D5FEF]'
                  }`}
                >
                  {doc.title}
                </button>
              ))}
            </div>

            <div className="mt-4 flex-1 overflow-y-auto space-y-4 pr-1">
              {activeLegalDoc.sections.map((sec) => (
                <div
                  key={sec.heading}
                  className="rounded-2xl border border-black/8 dark:border-white/8 bg-[#F7F8FC] dark:bg-white/[0.03] p-4"
                >
                  <h4 className="font-display text-sm font-bold text-[#04020D] dark:text-white mb-1.5">
                    {sec.heading}
                  </h4>
                  <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {sec.body}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 pt-4 border-t border-black/8 dark:border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setActiveLegalId(null)}
                className="rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
