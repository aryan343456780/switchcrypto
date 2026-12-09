import React, { useMemo, useState } from 'react';
import { RefreshCw, Search, TrendingDown, TrendingUp } from 'lucide-react';
import type { CryptoAsset } from '../data/currencies';
import { CurrencyIcon } from './CurrencyIcon';
import type { ExchangeMode } from './Navbar';

interface MarketPricesSectionProps {
  assets: CryptoAsset[];
  isLive: boolean;
  onRefresh: () => void;
  onQuickAction: (symbol: string, mode: ExchangeMode) => void;
}

const Sparkline: React.FC<{
  points: number[];
  positive: boolean;
  uid: string;
}> = ({ points, positive, uid }) => {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const w = 92;
  const h = 30;

  const coords = points.map((p, i) => ({
    x: (i / (points.length - 1)) * w,
    y: h - ((p - min) / span) * (h - 8) - 4,
  }));

  const d = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(' ');
  const area = `${d} L${w},${h} L0,${h} Z`;
  const stroke = positive ? '#10B981' : '#F43F5E';

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible">
      <defs>
        <linearGradient id={`spark-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${uid})`} />
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

function formatCompactUsd(num: number): string {
  if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(1)}M`;
  return `$${num.toLocaleString()}`;
}

export const LiveTickerBar: React.FC<{
  assets: CryptoAsset[];
  onQuickAction: (symbol: string, mode: ExchangeMode) => void;
}> = ({ assets, onQuickAction }) => {
  const doubled = [...assets, ...assets];
  return (
    <div className="border-y border-black/5 dark:border-white/[0.08] bg-white/60 dark:bg-[#0A0914]/80 backdrop-blur-md py-3 overflow-hidden">
      <div className="animate-marquee flex items-center gap-6 px-4">
        {doubled.map((a, idx) => (
          <button
            key={`${a.symbol}-${idx}`}
            onClick={() => onQuickAction(a.symbol, 'buy')}
            className="flex items-center gap-2.5 rounded-full border border-black/8 dark:border-white/10 bg-white dark:bg-white/[0.03] px-3.5 py-1.5 hover:border-[#5D5FEF]/50 transition-colors cursor-pointer shrink-0"
          >
            <CurrencyIcon symbol={a.symbol} color={a.color} size={20} />
            <span className="text-xs font-bold text-[#04020D] dark:text-white">
              {a.symbol}
            </span>
            <span className="font-mono-num text-xs font-medium text-slate-600 dark:text-slate-300">
              ${a.priceUsd >= 10 ? a.priceUsd.toLocaleString() : a.priceUsd.toFixed(3)}
            </span>
            <span
              className={`font-mono-num text-[11px] font-semibold ${
                a.change24h >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {a.change24h >= 0 ? '+' : ''}
              {a.change24h}%
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

export const MarketPricesSection: React.FC<MarketPricesSectionProps> = ({
  assets,
  isLive,
  onRefresh,
  onQuickAction,
}) => {
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');

  const categories = ['All', 'Layer 1', 'Stablecoin', 'Payments', 'DeFi'];

  const filtered = useMemo(() => {
    return assets.filter((a) => {
      const catOk = category === 'All' || a.category === category;
      const q = query.trim().toLowerCase();
      const qOk =
        !q || a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [assets, category, query]);

  return (
    <section id="prices" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#5D5FEF]/25 bg-[#5D5FEF]/10 px-3 py-1 text-xs font-semibold text-[#5D5FEF] dark:text-[#C5B5FF] mb-3">
              <span
                className={`h-2 w-2 rounded-full ${
                  isLive ? 'bg-emerald-500 animate-pulse' : 'bg-[#5D5FEF]'
                }`}
              />
              {isLive ? 'Live Binance & Market Feed' : 'Real-Time Reference Rates'}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#04020D] dark:text-white">
              Cryptocurrency Prices & Instant Buy
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Track live market prices, 24h momentum, and buy or swap any supported asset in one click.
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            className="self-start md:self-auto inline-flex items-center gap-2 rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#5D5FEF] transition-colors cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#5D5FEF]" />
            Refresh Rates
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  category === cat
                    ? 'bg-[#5D5FEF] text-white shadow-md shadow-[#5D5FEF]/25'
                    : 'bg-white dark:bg-white/[0.04] border border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-[#5D5FEF]/40'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter coins..."
              className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-white/[0.04] pl-10 pr-4 py-2 text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
            />
          </div>
        </div>

        {/* Table Card */}
        <div className="overflow-hidden rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0E0D18] shadow-xl shadow-black/5">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/8 dark:border-white/8 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-4 pl-6 pr-2 w-10 hidden sm:table-cell">#</th>
                  <th className="py-4 pl-6 sm:pl-2 pr-3">Asset</th>
                  <th className="py-4 px-3">Price (USD)</th>
                  <th className="py-4 px-3">24h Change</th>
                  <th className="py-4 px-3 hidden md:table-cell">7d Trend</th>
                  <th className="py-4 px-3 hidden lg:table-cell">Market Cap</th>
                  <th className="py-4 px-3 hidden xl:table-cell">24h Volume</th>
                  <th className="py-4 px-3 hidden sm:table-cell">Network</th>
                  <th className="py-4 pl-3 pr-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/5 dark:divide-white/5">
                {filtered.map((asset, index) => {
                  const pos = asset.change24h >= 0;
                  return (
                    <tr
                      key={asset.symbol}
                      className="hover:bg-[#5D5FEF]/[0.05] transition-colors"
                    >
                      <td className="py-4 pl-6 pr-2 font-mono-num text-xs font-semibold text-slate-400 hidden sm:table-cell">
                        {index + 1}
                      </td>
                      <td className="py-4 pl-6 sm:pl-2 pr-3">
                        <div className="flex items-center gap-3">
                          <CurrencyIcon
                            symbol={asset.symbol}
                            color={asset.color}
                            size={34}
                          />
                          <div>
                            <div className="font-bold text-sm text-[#04020D] dark:text-white">
                              {asset.name}
                            </div>
                            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {asset.symbol}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-3 font-mono-num text-sm font-bold text-[#04020D] dark:text-white">
                        $
                        {asset.priceUsd >= 10
                          ? asset.priceUsd.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : asset.priceUsd.toFixed(4)}
                      </td>

                      <td className="py-4 px-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono-num text-xs font-bold ${
                            pos
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {pos ? (
                            <TrendingUp className="h-3 w-3" />
                          ) : (
                            <TrendingDown className="h-3 w-3" />
                          )}
                          {pos ? '+' : ''}
                          {asset.change24h}%
                        </span>
                      </td>

                      <td className="py-4 px-3 hidden md:table-cell">
                        <Sparkline
                          points={asset.sparkline}
                          positive={pos}
                          uid={asset.symbol}
                        />
                      </td>

                      <td className="py-4 px-3 hidden lg:table-cell font-mono-num text-xs font-medium text-slate-600 dark:text-slate-300">
                        {formatCompactUsd(asset.marketCapUsd)}
                      </td>

                      <td className="py-4 px-3 hidden xl:table-cell font-mono-num text-xs font-medium text-slate-500 dark:text-slate-400">
                        {formatCompactUsd(asset.volume24hUsd)}
                      </td>

                      <td className="py-4 px-3 hidden sm:table-cell">
                        <span className="rounded-lg bg-black/5 dark:bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                          {asset.network}
                        </span>
                      </td>

                      <td className="py-4 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => onQuickAction(asset.symbol, 'buy')}
                            className="rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm shadow-[#5D5FEF]/30 transition-colors cursor-pointer"
                          >
                            Buy
                          </button>
                          <button
                            onClick={() => onQuickAction(asset.symbol, 'swap')}
                            className="hidden sm:inline-flex rounded-xl border border-black/10 dark:border-white/12 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#5D5FEF] transition-colors cursor-pointer"
                          >
                            Swap
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
