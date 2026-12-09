import { useEffect, useState, useCallback } from 'react';
import {
  type CryptoAsset,
  FIAT_CURRENCIES,
  INITIAL_CRYPTO_ASSETS,
} from '../data/currencies';

const DEFAULT_FIAT_RATES: Record<string, number> = Object.fromEntries(
  FIAT_CURRENCIES.map((f) => [f.code, f.rateFromUsd])
);

const BINANCE_SYMBOLS: Record<string, string> = {
  BTC: 'BTCUSDT',
  ETH: 'ETHUSDT',
  SOL: 'SOLUSDT',
  BNB: 'BNBUSDT',
  XRP: 'XRPUSDT',
  TON: 'TONUSDT',
  ADA: 'ADAUSDT',
  TRX: 'TRXUSDT',
  LTC: 'LTCUSDT',
  LINK: 'LINKUSDT',
  AVAX: 'AVAXUSDT',
  DOGE: 'DOGEUSDT',
};

export function useMarketPrices() {
  const [assets, setAssets] = useState<CryptoAsset[]>(INITIAL_CRYPTO_ASSETS);
  const [fiatRates, setFiatRates] = useState<Record<string, number>>(DEFAULT_FIAT_RATES);
  const [binanceUsdtInr, setBinanceUsdtInr] = useState<number>(103.7);
  const [isBinanceLive, setIsBinanceLive] = useState<boolean>(false);
  const [isLive, setIsLive] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchPrices = useCallback(async () => {
    try {
      // 1. Fetch Binance P2P UPI USDT/INR rate from local proxy endpoint
      const p2pPromise = fetch('/api/binance-p2p-usdt', {
        signal: AbortSignal.timeout(5000),
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      // 2. Fetch Binance Spot 24hr tickers for live crypto prices
      const symbolsParam = encodeURIComponent(
        JSON.stringify(Object.values(BINANCE_SYMBOLS))
      );
      const binanceSpotPromise = fetch(
        `https://api.binance.com/api/v3/ticker/24hr?symbols=${symbolsParam}`,
        { signal: AbortSignal.timeout(5000) }
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      // 3. Fetch CoinGecko for global fiat FX rates & market caps
      const ids = INITIAL_CRYPTO_ASSETS.map((a) => a.coingeckoId).join(',');
      const vs = FIAT_CURRENCIES.map((f) => f.code.toLowerCase()).join(',');
      const cgPromise = fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=${vs}&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true`,
        { signal: AbortSignal.timeout(5000) }
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      const [p2pData, binanceSpotData, cgData] = await Promise.all([
        p2pPromise,
        binanceSpotPromise,
        cgPromise,
      ]);

      if (p2pData && typeof p2pData.priceInr === 'number' && p2pData.priceInr > 0) {
        setBinanceUsdtInr(p2pData.priceInr);
        setIsBinanceLive(p2pData.source === 'binance-p2p');
      }

      if (cgData) {
        const usdtEntry = cgData.tether || cgData['usd-coin'];
        if (usdtEntry && typeof usdtEntry.usd === 'number' && usdtEntry.usd > 0) {
          setFiatRates((prev) => {
            const next = { ...prev };
            for (const f of FIAT_CURRENCIES) {
              const key = f.code.toLowerCase();
              if (typeof usdtEntry[key] === 'number' && usdtEntry[key] > 0) {
                next[f.code] = Number((usdtEntry[key] / usdtEntry.usd).toFixed(4));
              }
            }
            return next;
          });
        }
      }

      const binanceMap = new Map<string, { price: number; change: number }>();
      if (Array.isArray(binanceSpotData)) {
        for (const row of binanceSpotData) {
          const p = parseFloat(row?.lastPrice);
          const c = parseFloat(row?.priceChangePercent);
          if (row?.symbol && Number.isFinite(p) && p > 0) {
            binanceMap.set(row.symbol, {
              price: p,
              change: Number.isFinite(c) ? Number(c.toFixed(2)) : 0,
            });
          }
        }
      }

      if (binanceMap.size > 0 || cgData) {
        setAssets((prev) =>
          prev.map((asset) => {
            const bPair = BINANCE_SYMBOLS[asset.symbol];
            const bData = bPair ? binanceMap.get(bPair) : undefined;
            const entry = cgData ? cgData[asset.coingeckoId] : undefined;

            const nextPrice =
              bData?.price ??
              (entry && typeof entry.usd === 'number' ? entry.usd : asset.priceUsd);
            const nextChange =
              bData?.change ??
              (entry && typeof entry.usd_24h_change === 'number'
                ? Number(entry.usd_24h_change.toFixed(2))
                : asset.change24h);
            const nextCap =
              entry && typeof entry.usd_market_cap === 'number' && entry.usd_market_cap > 0
                ? entry.usd_market_cap
                : asset.marketCapUsd;
            const nextVol =
              entry && typeof entry.usd_24h_vol === 'number' && entry.usd_24h_vol > 0
                ? entry.usd_24h_vol
                : asset.volume24hUsd;

            const spark = [...asset.sparkline.slice(0, -1), nextPrice];
            return {
              ...asset,
              priceUsd: nextPrice,
              change24h: nextChange,
              marketCapUsd: nextCap,
              volume24hUsd: nextVol,
              sparkline: spark,
            };
          })
        );
        setIsLive(true);
        setLastUpdated(new Date());
      }
    } catch {
      setIsLive(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    const id = setInterval(fetchPrices, 30000);
    return () => clearInterval(id);
  }, [fetchPrices]);

  return {
    assets,
    fiatRates,
    binanceUsdtInr,
    isBinanceLive,
    isLive,
    lastUpdated,
    refresh: fetchPrices,
  };
}
