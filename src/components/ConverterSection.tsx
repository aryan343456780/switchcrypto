import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Calculator, Sparkles } from 'lucide-react';
import { type CryptoAsset, FIAT_CURRENCIES } from '../data/currencies';
import { CurrencyIcon } from './CurrencyIcon';
import type { ExchangeMode } from './Navbar';

interface ConverterSectionProps {
  assets: CryptoAsset[];
  fiatRates?: Record<string, number>;
  onLoadInWidget: (symbol: string, mode: ExchangeMode) => void;
}

export const ConverterSection: React.FC<ConverterSectionProps> = ({
  assets,
  fiatRates,
  onLoadInWidget,
}) => {
  const [amount, setAmount] = useState('1');
  const [fromCode, setFromCode] = useState('BTC');
  const [toCode, setToCode] = useState('USD');

  const allOptions = useMemo(() => {
    const cryptos = assets.map((a) => ({
      code: a.symbol,
      name: a.name,
      usdPrice: a.priceUsd,
      isFiat: false,
      color: a.color,
      flag: undefined as string | undefined,
    }));
    const fiats = FIAT_CURRENCIES.map((f) => {
      const rate = fiatRates?.[f.code] ?? f.rateFromUsd;
      return {
        code: f.code,
        name: f.name,
        usdPrice: 1 / rate,
        isFiat: true,
        color: '#5D5FEF',
        flag: f.flag,
      };
    });
    return [...cryptos, ...fiats];
  }, [assets, fiatRates]);

  const fromItem = allOptions.find((o) => o.code === fromCode) || allOptions[0];
  const toItem = allOptions.find((o) => o.code === toCode) || allOptions[allOptions.length - 6];

  const numericAmount = Math.max(0, parseFloat(amount) || 0);
  const converted =
    toItem.usdPrice > 0 ? (numericAmount * fromItem.usdPrice) / toItem.usdPrice : 0;
  const unitRate = toItem.usdPrice > 0 ? fromItem.usdPrice / toItem.usdPrice : 0;

  const popularPairs = [
    { from: 'BTC', to: 'USD', amt: '1' },
    { from: 'ETH', to: 'EUR', amt: '1' },
    { from: 'USDT', to: 'INR', amt: '100' },
    { from: 'SOL', to: 'USD', amt: '10' },
    { from: 'BTC', to: 'ETH', amt: '0.5' },
  ];

  const handleFlip = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  const triggerWidget = () => {
    if (!fromItem.isFiat && toItem.isFiat) {
      onLoadInWidget(fromItem.code, 'sell');
    } else if (fromItem.isFiat && !toItem.isFiat) {
      onLoadInWidget(toItem.code, 'buy');
    } else if (!fromItem.isFiat && !toItem.isFiat) {
      onLoadInWidget(fromItem.code, 'swap');
    } else {
      onLoadInWidget('BTC', 'buy');
    }
  };

  return (
    <section id="converter" className="py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-[32px] border border-black/10 dark:border-white/10 bg-gradient-to-br from-white via-[#F5F6FF] to-[#ECEEFF] dark:from-[#121121] dark:via-[#0D0C18] dark:to-[#171530] p-6 sm:p-10 shadow-2xl shadow-[#5D5FEF]/10">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#5D5FEF]/15 px-3 py-1 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                <Calculator className="h-3.5 w-3.5" />
                Live Crypto Calculator
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#04020D] dark:text-white leading-tight">
                Instant Crypto & Fiat Converter
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                Check real-time cross-rates across 14+ cryptocurrencies and major global fiat currencies before initiating your exchange.
              </p>

              <div className="flex flex-wrap gap-2 pt-2">
                {popularPairs.map((pair) => (
                  <button
                    key={`${pair.from}-${pair.to}`}
                    onClick={() => {
                      setFromCode(pair.from);
                      setToCode(pair.to);
                      setAmount(pair.amt);
                    }}
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-white/80 dark:bg-white/[0.05] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#5D5FEF] transition-colors cursor-pointer"
                  >
                    {pair.amt} {pair.from} → {pair.to}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#0A0914] p-5 sm:p-6 shadow-xl">
              <div className="grid sm:grid-cols-[1fr_auto_1fr] gap-3 items-center">
                {/* From */}
                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] p-3.5">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                    Amount
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-transparent font-mono-num text-xl font-bold text-[#04020D] dark:text-white outline-none"
                    />
                    <div className="flex items-center gap-1.5">
                      <CurrencyIcon
                        symbol={fromItem.code}
                        color={fromItem.color}
                        flag={fromItem.flag}
                        size={22}
                      />
                      <select
                        value={fromCode}
                        onChange={(e) => setFromCode(e.target.value)}
                        className="bg-transparent text-sm font-bold text-[#04020D] dark:text-white outline-none cursor-pointer"
                      >
                        {allOptions.map((o) => (
                          <option key={o.code} value={o.code} className="bg-white dark:bg-[#131220]">
                            {o.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Flip */}
                <button
                  type="button"
                  onClick={handleFlip}
                  aria-label="Swap converter currencies"
                  className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl border border-black/10 dark:border-white/12 bg-[#5D5FEF]/10 text-[#5D5FEF] dark:text-[#C5B5FF] hover:bg-[#5D5FEF] hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>

                {/* To */}
                <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] p-3.5">
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1.5">
                    Converted Value
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="w-full truncate font-mono-num text-xl font-bold text-emerald-500">
                      {converted >= 10
                        ? converted.toLocaleString(undefined, { maximumFractionDigits: 2 })
                        : converted.toFixed(6)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <CurrencyIcon
                        symbol={toItem.code}
                        color={toItem.color}
                        flag={toItem.flag}
                        size={22}
                      />
                      <select
                        value={toCode}
                        onChange={(e) => setToCode(e.target.value)}
                        className="bg-transparent text-sm font-bold text-[#04020D] dark:text-white outline-none cursor-pointer"
                      >
                        {allOptions.map((o) => (
                          <option key={o.code} value={o.code} className="bg-white dark:bg-[#131220]">
                            {o.code}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-black/8 dark:border-white/8">
                <div className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                  1 {fromItem.code} ={' '}
                  <span className="font-bold text-[#04020D] dark:text-white">
                    {unitRate >= 10
                      ? unitRate.toLocaleString(undefined, { maximumFractionDigits: 2 })
                      : unitRate.toFixed(6)}{' '}
                    {toItem.code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={triggerWidget}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-[#5D5FEF]/30 transition-all cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Exchange This Pair Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
