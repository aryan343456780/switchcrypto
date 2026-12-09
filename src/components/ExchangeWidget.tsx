import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ChevronDown,
  Clock,
  CreditCard,
  Info,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  type CryptoAsset,
  DEFAULT_USDT_TIERS,
  FIAT_CURRENCIES,
  type FiatCurrency,
  PAYMENT_METHODS,
  type PaymentMethod,
  USDT_TIER_BANDS,
  type UsdtRateTiers,
  resolveUsdtInrRate,
} from '../data/currencies';
import { CurrencyIcon } from './CurrencyIcon';
import type { ExchangeMode } from './Navbar';

export interface CheckoutDraft {
  mode: ExchangeMode;
  fromAmount: number;
  fromCode: string;
  fromName: string;
  fromIsFiat: boolean;
  toAmount: number;
  toCode: string;
  toName: string;
  toIsFiat: boolean;
  network: string;
  paymentMethod: PaymentMethod | null;
  feeUsd: number;
  networkFeeUsd: number;
  unitRate: number;
  sampleAddress: string;
}

interface ExchangeWidgetProps {
  mode: ExchangeMode;
  onModeChange: (mode: ExchangeMode) => void;
  assets: CryptoAsset[];
  fiatRates?: Record<string, number>;
  usdtTiers?: UsdtRateTiers;
  isLoggedIn?: boolean;
  selectedCryptoSymbol: string;
  onSelectCryptoSymbol: (sym: string) => void;
  onProceedCheckout: (draft: CheckoutDraft) => void;
}

export const ExchangeWidget: React.FC<ExchangeWidgetProps> = ({
  mode,
  onModeChange,
  assets,
  fiatRates,
  usdtTiers,
  isLoggedIn = false,
  selectedCryptoSymbol,
  onSelectCryptoSymbol,
  onProceedCheckout,
}) => {
  const [fiatCode, setFiatCode] = useState('USD');
  const [swapFromSymbol, setSwapFromSymbol] = useState('BTC');
  const [swapToSymbol, setSwapToSymbol] = useState('ETH');
  const [selectedNetwork, setSelectedNetwork] = useState('Bitcoin');
  const [paymentId, setPaymentId] = useState<PaymentMethod['id']>('card');
  const [fromInput, setFromInput] = useState<string>('500');
  const [isEditingTo, setIsEditingTo] = useState(false);
  const [toInput, setToInput] = useState<string>('');
  const [showBreakdown, setShowBreakdown] = useState(true);
  const [pickerTarget, setPickerTarget] = useState<'from' | 'to' | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');
  const [rateSeconds, setRateSeconds] = useState(895);

  useEffect(() => {
    const t = setInterval(() => {
      setRateSeconds((prev) => (prev <= 1 ? 900 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const fiat: FiatCurrency = useMemo(
    () => FIAT_CURRENCIES.find((f) => f.code === fiatCode) || FIAT_CURRENCIES[0],
    [fiatCode]
  );

  const mainCrypto: CryptoAsset = useMemo(
    () => assets.find((a) => a.symbol === selectedCryptoSymbol) || assets[0],
    [assets, selectedCryptoSymbol]
  );

  const swapFromAsset: CryptoAsset = useMemo(
    () => assets.find((a) => a.symbol === swapFromSymbol) || assets[0],
    [assets, swapFromSymbol]
  );

  const swapToAsset: CryptoAsset = useMemo(
    () => assets.find((a) => a.symbol === swapToSymbol) || assets[1],
    [assets, swapToSymbol]
  );

  // Sync network when target asset changes
  const receiveCrypto = mode === 'swap' ? swapToAsset : mainCrypto;
  useEffect(() => {
    setSelectedNetwork(receiveCrypto.networks[0]);
  }, [receiveCrypto.symbol]);

  // Adjust sensible default amounts when switching tabs
  useEffect(() => {
    setIsEditingTo(false);
    if (mode === 'buy') {
      setFromInput(String(fiat.presets[2] || 500));
    } else if (mode === 'sell') {
      setFromInput(mainCrypto.symbol === 'BTC' ? '0.05' : mainCrypto.priceUsd > 500 ? '1' : '150');
    } else {
      setFromInput(swapFromAsset.symbol === 'BTC' ? '0.1' : '1');
    }
  }, [mode]);

  const activePayment = useMemo(() => {
    const found = PAYMENT_METHODS.find((p) => p.id === paymentId) || PAYMENT_METHODS[0];
    if (mode === 'sell' && !found.supportsSell) {
      return PAYMENT_METHODS[0];
    }
    return found;
  }, [paymentId, mode]);

  const availablePayments = useMemo(
    () => (mode === 'sell' ? PAYMENT_METHODS.filter((p) => p.supportsSell) : PAYMENT_METHODS),
    [mode]
  );

  // Core pricing engine
  const effectiveFiatRate = fiatRates?.[fiat.code] ?? fiat.rateFromUsd;
  const inrRate = fiatRates?.INR ?? 92.5;
  const effectiveTiers = useMemo<UsdtRateTiers>(
    () => ({
      ...DEFAULT_USDT_TIERS,
      ...(usdtTiers || {}),
    }),
    [usdtTiers]
  );

  const calculation = useMemo(() => {
    const serviceFeePct = mode === 'swap' ? 0.85 : activePayment.feePercent;
    const netFeeUsd = mode === 'sell' ? 0.5 : receiveCrypto.networkFeeUsd;

    if (mode === 'buy') {
      const isUsdtTiered =
        mainCrypto.symbol === 'USDT' &&
        (activePayment.id === 'upi' || activePayment.id === 'card');
      const isUsdtUpi = mainCrypto.symbol === 'USDT' && activePayment.id === 'upi';
      const toFiatRate = (inrUnitRate: number) =>
        fiat.code === 'INR'
          ? inrUnitRate
          : inrUnitRate * (effectiveFiatRate / inrRate);
      const netFeeFiat = netFeeUsd * effectiveFiatRate;
      const formatRateLabel = (pricePerCoin: number) =>
        `1 ${mainCrypto.symbol} ≈ ${fiat.symbol}${pricePerCoin.toLocaleString(
          undefined,
          {
            minimumFractionDigits: isUsdtTiered && pricePerCoin >= 10 ? 2 : 0,
            maximumFractionDigits: pricePerCoin < 10 ? 4 : 2,
          }
        )}`;

      if (!isEditingTo) {
        const spend = Math.max(0, parseFloat(fromInput) || 0);
        const spendInInr =
          fiat.code === 'INR' ? spend : (spend / effectiveFiatRate) * inrRate;
        const tieredInrRate = resolveUsdtInrRate(
          spendInInr,
          activePayment.id,
          effectiveTiers
        );
        const isUsdtUpiBulk = isUsdtTiered && spendInInr >= 200000;
        const fiatPricePerCoin = isUsdtTiered
          ? toFiatRate(tieredInrRate)
          : mainCrypto.priceUsd * effectiveFiatRate;

        const serviceFeeFiat = spend * (serviceFeePct / 100);
        const netSpendFiat = Math.max(0, spend - serviceFeeFiat - netFeeFiat);
        const receive = fiatPricePerCoin > 0 ? netSpendFiat / fiatPricePerCoin : 0;
        return {
          fromAmount: spend,
          toAmount: receive,
          feeUsd: serviceFeeFiat / effectiveFiatRate,
          networkFeeUsd: netFeeUsd,
          unitRate: fiatPricePerCoin,
          isUsdtUpi,
          isUsdtUpiBulk,
          realUsdtInr: tieredInrRate,
          rateLabel: formatRateLabel(fiatPricePerCoin),
        };
      } else {
        const want = Math.max(0, parseFloat(toInput) || 0);
        let tieredInrRate = resolveUsdtInrRate(0, activePayment.id, effectiveTiers);
        let matchedSpendInInr = 0;

        if (isUsdtTiered) {
          for (const band of USDT_TIER_BANDS) {
            const candidateInrRate = resolveUsdtInrRate(
              band.minInr,
              activePayment.id,
              effectiveTiers
            );
            const candidateFiatRate = toFiatRate(candidateInrRate);
            const candidateSpend =
              (want * candidateFiatRate + netFeeFiat) / (1 - serviceFeePct / 100);
            const candidateSpendInInr =
              fiat.code === 'INR'
                ? candidateSpend
                : (candidateSpend / effectiveFiatRate) * inrRate;
            if (candidateSpendInInr >= band.minInr) {
              tieredInrRate = candidateInrRate;
              matchedSpendInInr = candidateSpendInInr;
              break;
            }
          }
        }

        const isUsdtUpiBulk = isUsdtTiered && matchedSpendInInr >= 200000;
        const fiatPricePerCoin = isUsdtTiered
          ? toFiatRate(tieredInrRate)
          : mainCrypto.priceUsd * effectiveFiatRate;

        const rawFiat = want * fiatPricePerCoin;
        const spend = (rawFiat + netFeeFiat) / (1 - serviceFeePct / 100);
        const serviceFeeFiat = spend * (serviceFeePct / 100);
        return {
          fromAmount: spend,
          toAmount: want,
          feeUsd: serviceFeeFiat / effectiveFiatRate,
          networkFeeUsd: netFeeUsd,
          unitRate: fiatPricePerCoin,
          isUsdtUpi,
          isUsdtUpiBulk,
          realUsdtInr: tieredInrRate,
          rateLabel: formatRateLabel(fiatPricePerCoin),
        };
      }
    }

    if (mode === 'sell') {
      const fiatPricePerCoin = mainCrypto.priceUsd * effectiveFiatRate;
      if (!isEditingTo) {
        const sellQty = Math.max(0, parseFloat(fromInput) || 0);
        const grossFiat = sellQty * fiatPricePerCoin;
        const feeFiat = grossFiat * (serviceFeePct / 100);
        const payoutFiat = Math.max(0, grossFiat - feeFiat);
        return {
          fromAmount: sellQty,
          toAmount: payoutFiat,
          feeUsd: feeFiat / effectiveFiatRate,
          networkFeeUsd: 0.5,
          unitRate: fiatPricePerCoin,
          isUsdtUpi: false,
          isUsdtUpiBulk: false,
          realUsdtInr: mainCrypto.priceUsd * inrRate,
          rateLabel: `1 ${mainCrypto.symbol} ≈ ${fiat.symbol}${fiatPricePerCoin.toLocaleString(
            undefined,
            { maximumFractionDigits: fiatPricePerCoin < 10 ? 4 : 2 }
          )}`,
        };
      } else {
        const wantFiat = Math.max(0, parseFloat(toInput) || 0);
        const grossFiat = wantFiat / (1 - serviceFeePct / 100);
        const sellQty = fiatPricePerCoin > 0 ? grossFiat / fiatPricePerCoin : 0;
        const feeFiat = grossFiat - wantFiat;
        return {
          fromAmount: sellQty,
          toAmount: wantFiat,
          feeUsd: feeFiat / effectiveFiatRate,
          networkFeeUsd: 0.5,
          unitRate: fiatPricePerCoin,
          isUsdtUpi: false,
          isUsdtUpiBulk: false,
          realUsdtInr: mainCrypto.priceUsd * inrRate,
          rateLabel: `1 ${mainCrypto.symbol} ≈ ${fiat.symbol}${fiatPricePerCoin.toLocaleString(
            undefined,
            { maximumFractionDigits: fiatPricePerCoin < 10 ? 4 : 2 }
          )}`,
        };
      }
    }

    // SWAP mode
    const crossRate =
      swapToAsset.priceUsd > 0 ? swapFromAsset.priceUsd / swapToAsset.priceUsd : 0;
    if (!isEditingTo) {
      const sendQty = Math.max(0, parseFloat(fromInput) || 0);
      const sendUsd = sendQty * swapFromAsset.priceUsd;
      const feeUsd = sendUsd * (serviceFeePct / 100);
      const netUsd = Math.max(0, sendUsd - feeUsd - swapToAsset.networkFeeUsd);
      const receiveQty = swapToAsset.priceUsd > 0 ? netUsd / swapToAsset.priceUsd : 0;
      return {
        fromAmount: sendQty,
        toAmount: receiveQty,
        feeUsd,
        networkFeeUsd: swapToAsset.networkFeeUsd,
        unitRate: crossRate,
        isUsdtUpi: false,
        isUsdtUpiBulk: false,
        realUsdtInr: mainCrypto.priceUsd * inrRate,
        rateLabel: `1 ${swapFromAsset.symbol} ≈ ${crossRate.toFixed(
          crossRate >= 10 ? 4 : 6
        )} ${swapToAsset.symbol}`,
      };
    } else {
      const wantQty = Math.max(0, parseFloat(toInput) || 0);
      const wantUsd = wantQty * swapToAsset.priceUsd;
      const sendUsd = (wantUsd + swapToAsset.networkFeeUsd) / (1 - serviceFeePct / 100);
      const sendQty = swapFromAsset.priceUsd > 0 ? sendUsd / swapFromAsset.priceUsd : 0;
      const feeUsd = sendUsd * (serviceFeePct / 100);
      return {
        fromAmount: sendQty,
        toAmount: wantQty,
        feeUsd,
        networkFeeUsd: swapToAsset.networkFeeUsd,
        unitRate: crossRate,
        isUsdtUpi: false,
        isUsdtUpiBulk: false,
        realUsdtInr: mainCrypto.priceUsd * inrRate,
        rateLabel: `1 ${swapFromAsset.symbol} ≈ ${crossRate.toFixed(
          crossRate >= 10 ? 4 : 6
        )} ${swapToAsset.symbol}`,
      };
    }
  }, [
    mode,
    fiat,
    effectiveFiatRate,
    inrRate,
    effectiveTiers,
    mainCrypto,
    swapFromAsset,
    swapToAsset,
    activePayment,
    fromInput,
    toInput,
    isEditingTo,
    receiveCrypto,
  ]);

  const formatAmount = (val: number, isFiat: boolean) => {
    if (!Number.isFinite(val) || val <= 0) return '0';
    if (isFiat) return val.toFixed(2);
    if (val >= 100) return val.toFixed(3);
    if (val >= 1) return val.toFixed(5);
    return val.toFixed(6);
  };

  const displayFrom = isEditingTo
    ? formatAmount(calculation.fromAmount, mode === 'buy')
    : fromInput;
  const displayTo = isEditingTo
    ? toInput
    : formatAmount(calculation.toAmount, mode === 'sell');

  const handleFlip = () => {
    if (mode === 'buy') {
      onModeChange('sell');
    } else if (mode === 'sell') {
      onModeChange('buy');
    } else {
      const prevFrom = swapFromSymbol;
      setSwapFromSymbol(swapToSymbol);
      setSwapToSymbol(prevFrom);
    }
  };

  const handleCheckout = () => {
    if (calculation.fromAmount <= 0 || calculation.toAmount <= 0) return;
    onProceedCheckout({
      mode,
      fromAmount: Number(calculation.fromAmount.toFixed(mode === 'buy' ? 2 : 6)),
      fromCode: mode === 'buy' ? fiat.code : mode === 'sell' ? mainCrypto.symbol : swapFromAsset.symbol,
      fromName: mode === 'buy' ? fiat.name : mode === 'sell' ? mainCrypto.name : swapFromAsset.name,
      fromIsFiat: mode === 'buy',
      toAmount: Number(calculation.toAmount.toFixed(mode === 'sell' ? 2 : 6)),
      toCode: mode === 'sell' ? fiat.code : mode === 'buy' ? mainCrypto.symbol : swapToAsset.symbol,
      toName: mode === 'sell' ? fiat.name : mode === 'buy' ? mainCrypto.name : swapToAsset.name,
      toIsFiat: mode === 'sell',
      network: mode === 'sell' ? activePayment.name : selectedNetwork,
      paymentMethod: mode === 'swap' ? null : activePayment,
      feeUsd: calculation.feeUsd,
      networkFeeUsd: calculation.networkFeeUsd,
      unitRate: calculation.unitRate,
      sampleAddress: receiveCrypto.sampleAddress,
    });
  };

  const mins = Math.floor(rateSeconds / 60);
  const secs = String(rateSeconds % 60).padStart(2, '0');

  const pickerIsFiat =
    (pickerTarget === 'from' && mode === 'buy') ||
    (pickerTarget === 'to' && mode === 'sell');

  const ctaText =
    mode === 'buy'
      ? `Buy ${mainCrypto.name} Now`
      : mode === 'sell'
      ? `Sell ${mainCrypto.name} for ${fiat.code}`
      : `Swap ${swapFromAsset.symbol} → ${swapToAsset.symbol}`;

  return (
    <div className="relative">
      {/* Ambient Indigo + Emerald Glow */}
      <div className="pointer-events-none absolute -inset-4 rounded-[40px] bg-gradient-to-tr from-[#5D5FEF]/30 via-[#8B7BFF]/12 to-[#10B981]/20 blur-2xl" />

      <div className="relative overflow-hidden rounded-[28px] border border-black/10 dark:border-white/15 ring-1 ring-black/5 dark:ring-white/[0.06] bg-white/95 dark:bg-[#100F1B]/95 backdrop-blur-2xl p-5 sm:p-6 shadow-[0_28px_80px_-15px_rgba(93,95,239,0.34)]">
        {/* Specular Top Edge Highlight */}
        <div className="pointer-events-none absolute inset-x-10 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#8B7BFF] to-transparent" />
        {/* Segmented Tabs: Buy | Sell | Swap */}
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F1F2F8] dark:bg-white/[0.05] p-1.5 mb-5">
          {(['buy', 'sell', 'swap'] as ExchangeMode[]).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                onClick={() => onModeChange(tab)}
                className={`rounded-xl py-2.5 text-sm font-semibold capitalize transition-all cursor-pointer ${
                  active
                    ? 'bg-[#5D5FEF] text-white shadow-md shadow-[#5D5FEF]/30'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab === 'buy' ? 'Buy' : tab === 'sell' ? 'Sell' : 'Swap'}
              </button>
            );
          })}
        </div>

        {/* You Send Input Box */}
        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] p-4 transition-colors focus-within:border-[#5D5FEF]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            <span>You Send</span>
            {mode === 'buy' && (
              <div className="flex items-center gap-1">
                {fiat.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setIsEditingTo(false);
                      setFromInput(String(preset));
                    }}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      Number(displayFrom) === preset
                        ? 'bg-[#5D5FEF]/15 text-[#5D5FEF] dark:text-[#C5B5FF]'
                        : 'bg-black/5 dark:bg-white/5 hover:bg-[#5D5FEF]/10'
                    }`}
                  >
                    {fiat.symbol}
                    {fiat.code === 'INR' && preset >= 100000
                      ? `${preset / 100000}L`
                      : preset >= 1000
                      ? `${preset / 1000}k`
                      : preset}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <input
              type="number"
              min="0"
              step="any"
              value={displayFrom}
              onChange={(e) => {
                setIsEditingTo(false);
                setFromInput(e.target.value);
              }}
              aria-label="You send amount"
              className="w-full bg-transparent font-mono-num text-2xl sm:text-3xl font-bold text-[#04020D] dark:text-white outline-none"
              placeholder="0.00"
            />

            <button
              type="button"
              onClick={() => {
                setPickerQuery('');
                setPickerTarget('from');
              }}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#1B1A2A] px-3 py-2 shadow-sm hover:border-[#5D5FEF]/60 transition-colors cursor-pointer"
            >
              {mode === 'buy' ? (
                <CurrencyIcon symbol={fiat.code} flag={fiat.flag} size={24} />
              ) : mode === 'sell' ? (
                <CurrencyIcon symbol={mainCrypto.symbol} color={mainCrypto.color} size={24} />
              ) : (
                <CurrencyIcon
                  symbol={swapFromAsset.symbol}
                  color={swapFromAsset.color}
                  size={24}
                />
              )}
              <div className="text-left">
                <div className="text-sm font-bold leading-tight text-[#04020D] dark:text-white">
                  {mode === 'buy'
                    ? fiat.code
                    : mode === 'sell'
                    ? mainCrypto.symbol
                    : swapFromAsset.symbol}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                  {mode === 'buy'
                    ? 'Fiat'
                    : mode === 'sell'
                    ? mainCrypto.network
                    : swapFromAsset.network}
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Middle Rate & Flip Connector */}
        <div className="relative my-3 flex items-center justify-between px-2">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-mono-num font-medium text-slate-700 dark:text-slate-200">
              {calculation.rateLabel}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#5D5FEF]/10 px-2 py-0.5 text-[11px] font-medium text-[#5D5FEF] dark:text-[#C5B5FF]">
              <Lock className="h-3 w-3" />
              {mins}:{secs}
            </span>
            <button
              type="button"
              onClick={handleFlip}
              title="Flip currencies"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#1B1A2A] text-[#5D5FEF] dark:text-[#C5B5FF] hover:scale-105 hover:border-[#5D5FEF] transition-all cursor-pointer shadow-sm"
            >
              <ArrowDownUp className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* You Get Output Box */}
        <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] p-4 transition-colors focus-within:border-[#5D5FEF]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
            <span>You Get (Estimated)</span>
            {mode !== 'sell' && receiveCrypto.networks.length > 1 && (
              <div className="flex items-center gap-1">
                {receiveCrypto.networks.slice(0, 3).map((net) => (
                  <button
                    key={net}
                    type="button"
                    onClick={() => setSelectedNetwork(net)}
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                      selectedNetwork === net
                        ? 'bg-[#5D5FEF] text-white'
                        : 'bg-black/5 dark:bg-white/10 text-slate-500 dark:text-slate-300'
                    }`}
                  >
                    {net}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <input
              type="number"
              min="0"
              step="any"
              value={displayTo}
              onChange={(e) => {
                setIsEditingTo(true);
                setToInput(e.target.value);
              }}
              aria-label="You get amount"
              className="w-full bg-transparent font-mono-num text-2xl sm:text-3xl font-bold text-[#04020D] dark:text-white outline-none"
              placeholder="0.00"
            />

            <button
              type="button"
              onClick={() => {
                setPickerQuery('');
                setPickerTarget('to');
              }}
              className="flex shrink-0 items-center gap-2 rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#1B1A2A] px-3 py-2 shadow-sm hover:border-[#5D5FEF]/60 transition-colors cursor-pointer"
            >
              {mode === 'sell' ? (
                <CurrencyIcon symbol={fiat.code} flag={fiat.flag} size={24} />
              ) : (
                <CurrencyIcon
                  symbol={receiveCrypto.symbol}
                  color={receiveCrypto.color}
                  size={24}
                />
              )}
              <div className="text-left">
                <div className="text-sm font-bold leading-tight text-[#04020D] dark:text-white">
                  {mode === 'sell' ? fiat.code : receiveCrypto.symbol}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                  {mode === 'sell' ? 'Fiat Payout' : selectedNetwork}
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Payment Method Selector (Buy & Sell) */}
        {mode !== 'swap' && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
              <span className="flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-[#5D5FEF]" />
                {mode === 'buy' ? 'Payment Method' : 'Payout Method'}
              </span>
              <span className="text-[11px] text-emerald-500 font-semibold">
                {activePayment.speed}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {availablePayments.slice(0, 3).map((pm) => {
                const selected = activePayment.id === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentId(pm.id)}
                    className={`relative flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#5D5FEF] bg-[#5D5FEF]/10 dark:bg-[#5D5FEF]/20'
                        : 'border-black/10 dark:border-white/10 hover:border-[#5D5FEF]/40'
                    }`}
                  >
                    {pm.badge && (
                      <span className="mb-1 rounded-full bg-[#5D5FEF] px-1.5 py-0.5 text-[9px] font-bold text-white">
                        {pm.badge}
                      </span>
                    )}
                    <span className="text-xs font-bold text-[#04020D] dark:text-white leading-tight">
                      {pm.name}
                    </span>
                    <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                      {pm.feePercent}% fee
                    </span>
                  </button>
                );
              })}
            </div>
            {availablePayments.length > 3 && (
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                {availablePayments.slice(3).map((pm) => {
                  const selected = activePayment.id === pm.id;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentId(pm.id)}
                      className={`flex flex-col items-start rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'border-[#5D5FEF] bg-[#5D5FEF]/10 dark:bg-[#5D5FEF]/20'
                          : 'border-black/10 dark:border-white/10 hover:border-[#5D5FEF]/40'
                      }`}
                    >
                      {pm.badge && (
                        <span className="mb-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-400">
                          {pm.badge}
                        </span>
                      )}
                      <span className="text-xs font-bold text-[#04020D] dark:text-white leading-tight">
                        {pm.name}
                      </span>
                      <span className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                        {pm.feePercent}% fee
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Fee & Rate Breakdown */}
        <div className="mt-4 rounded-2xl border border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02] px-3.5 py-2.5">
          <button
            type="button"
            onClick={() => setShowBreakdown((s) => !s)}
            className="flex w-full items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5 text-[#5D5FEF]" />
              Transparent Fee Summary
            </span>
            <span className="flex items-center gap-1 font-mono-num text-[11px]">
              Total fees ~${(calculation.feeUsd + calculation.networkFeeUsd).toFixed(2)}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  showBreakdown ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {showBreakdown && (
            <div className="mt-2.5 space-y-1.5 border-t border-black/5 dark:border-white/5 pt-2.5 text-xs">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Service & Processing Fee</span>
                <span className="font-mono-num text-slate-800 dark:text-slate-200">
                  ${calculation.feeUsd.toFixed(2)} (
                  {mode === 'swap' ? '0.85%' : `${activePayment.feePercent}%`})
                </span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Blockchain Network Fee</span>
                <span className="font-mono-num text-slate-800 dark:text-slate-200">
                  ${calculation.networkFeeUsd.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Estimated Delivery</span>
                <span className="flex items-center gap-1 font-medium text-emerald-500">
                  <Clock className="h-3 w-3" />
                  {mode === 'swap' ? '~4-7 mins' : activePayment.speed}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* CTA Button */}
        <button
          type="button"
          onClick={handleCheckout}
          disabled={calculation.fromAmount <= 0 || calculation.toAmount <= 0}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#5D5FEF] to-[#746BFF] hover:from-[#6A6CFF] hover:to-[#857DFF] disabled:opacity-50 py-4 text-base font-bold text-white shadow-xl shadow-[#5D5FEF]/35 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
        >
          {isLoggedIn ? (
            <>
              <Sparkles className="h-4 w-4" />
              {ctaText}
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              Sign In to {ctaText}
            </>
          )}
        </button>

        {/* Compliance Footer inside Widget */}
        <div className="mt-3.5 flex items-center justify-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            3D Secure Checkout
          </span>
          <span>•</span>
          <span>Non-Custodial Delivery</span>
        </div>
      </div>

      {/* Currency Picker Modal */}
      {pickerTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#131220] p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[#04020D] dark:text-white">
                {pickerIsFiat ? 'Select Fiat Currency' : 'Select Cryptocurrency'}
              </h3>
              <button
                onClick={() => setPickerTarget(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                autoFocus
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="Search by name or ticker..."
                className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.04] pl-10 pr-4 py-2.5 text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
              {pickerIsFiat
                ? FIAT_CURRENCIES.filter(
                    (item) =>
                      item.code.toLowerCase().includes(pickerQuery.toLowerCase()) ||
                      item.name.toLowerCase().includes(pickerQuery.toLowerCase())
                  ).map((item) => (
                    <button
                      key={item.code}
                      onClick={() => {
                        setFiatCode(item.code);
                        if (mode === 'buy' && !isEditingTo) {
                          setFromInput(String(item.presets[2] || 500));
                        }
                        setPickerTarget(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-3 transition-colors cursor-pointer ${
                        fiatCode === item.code
                          ? 'bg-[#5D5FEF]/12 text-[#5D5FEF] dark:text-[#C5B5FF]'
                          : 'hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <CurrencyIcon symbol={item.code} flag={item.flag} size={30} />
                        <div className="text-left">
                          <div className="text-sm font-bold text-[#04020D] dark:text-white">
                            {item.code}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {item.name}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-semibold text-slate-500">
                        {item.symbol}
                      </span>
                    </button>
                  ))
                : assets
                    .filter(
                      (item) =>
                        item.symbol.toLowerCase().includes(pickerQuery.toLowerCase()) ||
                        item.name.toLowerCase().includes(pickerQuery.toLowerCase())
                    )
                    .map((item) => {
                      const isSelected =
                        mode === 'swap'
                          ? pickerTarget === 'from'
                            ? swapFromSymbol === item.symbol
                            : swapToSymbol === item.symbol
                          : selectedCryptoSymbol === item.symbol;
                      return (
                        <button
                          key={item.symbol}
                          onClick={() => {
                            if (mode === 'swap') {
                              if (pickerTarget === 'from') {
                                if (item.symbol === swapToSymbol) {
                                  setSwapToSymbol(swapFromSymbol);
                                }
                                setSwapFromSymbol(item.symbol);
                              } else {
                                if (item.symbol === swapFromSymbol) {
                                  setSwapFromSymbol(swapToSymbol);
                                }
                                setSwapToSymbol(item.symbol);
                              }
                            } else {
                              onSelectCryptoSymbol(item.symbol);
                            }
                            setPickerTarget(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-3 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#5D5FEF]/12'
                              : 'hover:bg-black/5 dark:hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <CurrencyIcon symbol={item.symbol} color={item.color} size={30} />
                            <div className="text-left">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-[#04020D] dark:text-white">
                                  {item.symbol}
                                </span>
                                <span className="rounded-md bg-black/5 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:text-slate-300">
                                  {item.network}
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {item.name}
                              </div>
                            </div>
                          </div>
                          <div className="text-right font-mono-num">
                            <div className="text-xs font-semibold text-[#04020D] dark:text-white">
                              ${item.priceUsd.toLocaleString()}
                            </div>
                            <div
                              className={`text-[11px] font-medium ${
                                item.change24h >= 0 ? 'text-emerald-500' : 'text-rose-500'
                              }`}
                            >
                              {item.change24h >= 0 ? '+' : ''}
                              {item.change24h}%
                            </div>
                          </div>
                        </button>
                      );
                    })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
