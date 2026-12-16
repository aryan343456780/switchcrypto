export interface FiatCurrency {
  code: string;
  name: string;
  symbol: string;
  rateFromUsd: number;
  flag: string;
  minAmount: number;
  maxAmount: number;
  presets: number[];
}

export interface CryptoAsset {
  symbol: string;
  name: string;
  coingeckoId: string;
  network: string;
  networks: string[];
  color: string;
  category: 'Layer 1' | 'Stablecoin' | 'DeFi' | 'Payments';
  priceUsd: number;
  change24h: number;
  marketCapUsd: number;
  volume24hUsd: number;
  sparkline: number[];
  sampleAddress: string;
  networkFeeUsd: number;
}

export interface PaymentMethod {
  id: 'card' | 'apple_pay' | 'google_pay' | 'sepa' | 'bank_wire' | 'upi';
  name: string;
  subtitle: string;
  feePercent: number;
  speed: string;
  badge?: string;
  supportsSell?: boolean;
}

export type OrderStatus =
  | 'awaiting_payment'
  | 'verifying'
  | 'completed'
  | 'rejected'
  | 'cancelled'
  | 'appealed';

export type EscrowStatus =
  | 'not_locked'
  | 'escrow_held'
  | 'dispute_review'
  | 'escrow_released'
  | 'escrow_refunded'
  | 'cancelled';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'admin' | 'escrow' | 'system';
  text: string;
  image?: string;
  time: string;
}

export interface UsdtRateTiers {
  tier1kTo10k: number;
  tier10kTo50k: number;
  tier50kTo100k: number;
  tier100kTo150k: number;
  tier150kTo200k: number;
  tierAbove200k: number;
}

export const DEFAULT_USDT_TIERS: UsdtRateTiers = {
  tier1kTo10k: 105.65,
  tier10kTo50k: 105.05,
  tier50kTo100k: 104.75,
  tier100kTo150k: 103.45,
  tier150kTo200k: 103,
  tierAbove200k: 95.05,
};

export interface UsdtTierBand {
  key: keyof UsdtRateTiers;
  minInr: number;
  label: string;
}

/** Ordered descending by threshold so the first matching tier wins. */
export const USDT_TIER_BANDS: UsdtTierBand[] = [
  { key: 'tierAbove200k', minInr: 200000, label: '₹2,00,000+' },
  { key: 'tier150kTo200k', minInr: 150000, label: '₹1,50,000 – ₹1,99,999' },
  { key: 'tier100kTo150k', minInr: 100000, label: '₹1,00,000 – ₹1,49,999' },
  { key: 'tier50kTo100k', minInr: 50000, label: '₹50,000 – ₹99,999' },
  { key: 'tier10kTo50k', minInr: 10000, label: '₹10,000 – ₹49,999' },
  { key: 'tier1kTo10k', minInr: 0, label: '₹1,000 – ₹9,999' },
];

export const NETWORK_FEES_USD: Record<string, number> = {
  'TRC-20': 1.0,
  'BEP-20': 0.05,
  'ERC-20': 2.5,
  SOL: 0.01,
  Solana: 0.01,
  Bitcoin: 2.4,
  Lightning: 0.02,
  Arbitrum: 0.1,
  Base: 0.1,
  Optimism: 0.1,
  Polygon: 0.1,
  TON: 0.1,
  Ripple: 0.02,
  Cardano: 0.2,
  Litecoin: 0.05,
  'C-Chain': 0.15,
  Dogecoin: 0.15,
};

export function resolveNetworkFeeUsd(
  network: string,
  symbol: string,
  fallbackFeeUsd = 1.0
): number {
  if (symbol === 'TRX' && network === 'TRC-20') return 0.05;
  if (symbol === 'ETH' && network === 'ERC-20') return 1.85;
  return NETWORK_FEES_USD[network] ?? fallbackFeeUsd;
}

export function resolveUsdtInrRate(
  spendInInr: number,
  paymentMethodId: string,
  tiers: UsdtRateTiers = DEFAULT_USDT_TIERS
): number {
  const band =
    USDT_TIER_BANDS.find((b) => spendInInr >= b.minInr) ??
    USDT_TIER_BANDS[USDT_TIER_BANDS.length - 1];
  const upiRate = tiers[band.key] ?? DEFAULT_USDT_TIERS[band.key];
  return paymentMethodId === 'card'
    ? Number((upiRate * 0.99).toFixed(4))
    : upiRate;
}

export interface P2PSettings {
  upiId: string;
  merchantName: string;
  upiQrImage?: string;
  cardPaymentLink?: string;
  bankName?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankIfscOrBic?: string;
  sepaIban?: string;
  sepaBic?: string;
  telegramEnabled?: boolean;
  telegramWebhookUrl?: string;
  aiAutoReplyEnabled?: boolean;
  aiWebhookUrl?: string;
  rateBelow2L: number;
  rateAbove2L: number;
  usdtTiers?: UsdtRateTiers;
  trc20DepositAddress?: string;
  evmDepositAddress?: string;
  btcDepositAddress?: string;
}

export interface OrderRecord {
  id: string;
  mode: 'buy' | 'sell' | 'swap';
  fromAmount: number;
  fromCurrency: string;
  toAmount: number;
  toCurrency: string;
  network?: string;
  paymentMethod?: string;
  paymentMethodId?: PaymentMethod['id'] | 'swap';
  walletAddress: string;
  feeUsd: number;
  rate: number;
  status: OrderStatus;
  txHash: string;
  utrNumber?: string;
  proofImage?: string;
  adminNote?: string;
  escrowStatus?: EscrowStatus;
  escrowNote?: string;
  paidAtMs?: number;
  appealReason?: string;
  appealedAtMs?: number;
  cancelReason?: string;
  buyerUid?: string;
  buyerEmail?: string;
  buyerName?: string;
  createdAtMs?: number;
  createdAt: string;
  messages: ChatMessage[];
}

export interface SupportMessage {
  id: string;
  sender: 'customer' | 'admin' | 'bot';
  text: string;
  time: string;
}

export interface SupportTicket {
  id: string;
  userUid?: string;
  userEmail?: string;
  userName: string;
  status: 'open' | 'resolved';
  createdAtMs: number;
  updatedAtMs: number;
  lastMessage: string;
  messages: SupportMessage[];
}

export const FIAT_CURRENCIES: FiatCurrency[] = [
  {
    code: 'USD',
    name: 'US Dollar',
    symbol: '$',
    rateFromUsd: 1,
    flag: '🇺🇸',
    minAmount: 15,
    maxAmount: 25000,
    presets: [100, 250, 500, 1000],
  },
  {
    code: 'EUR',
    name: 'Euro',
    symbol: '€',
    rateFromUsd: 0.92,
    flag: '🇪🇺',
    minAmount: 15,
    maxAmount: 25000,
    presets: [100, 250, 500, 1000],
  },
  {
    code: 'GBP',
    name: 'British Pound',
    symbol: '£',
    rateFromUsd: 0.79,
    flag: '🇬🇧',
    minAmount: 15,
    maxAmount: 20000,
    presets: [100, 250, 500, 1000],
  },
  {
    code: 'INR',
    name: 'Indian Rupee',
    symbol: '₹',
    rateFromUsd: 92.5,
    flag: '🇮🇳',
    minAmount: 1500,
    maxAmount: 2000000,
    presets: [5000, 25000, 100000, 200000],
  },
  {
    code: 'AED',
    name: 'UAE Dirham',
    symbol: 'د.إ',
    rateFromUsd: 3.67,
    flag: '🇦🇪',
    minAmount: 60,
    maxAmount: 90000,
    presets: [500, 1000, 2500, 5000],
  },
  {
    code: 'CAD',
    name: 'Canadian Dollar',
    symbol: 'C$',
    rateFromUsd: 1.39,
    flag: '🇨🇦',
    minAmount: 20,
    maxAmount: 30000,
    presets: [150, 350, 750, 1500],
  },
];

export const INITIAL_CRYPTO_ASSETS: CryptoAsset[] = [
  {
    symbol: 'BTC',
    name: 'Bitcoin',
    coingeckoId: 'bitcoin',
    network: 'Bitcoin',
    networks: ['Bitcoin', 'Lightning'],
    color: '#F7931A',
    category: 'Layer 1',
    priceUsd: 96420.5,
    change24h: 2.84,
    marketCapUsd: 1908000000000,
    volume24hUsd: 46200000000,
    sparkline: [91200, 92100, 91800, 93400, 94100, 93800, 95200, 96420],
    sampleAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    networkFeeUsd: 2.4,
  },
  {
    symbol: 'ETH',
    name: 'Ethereum',
    coingeckoId: 'ethereum',
    network: 'ERC-20',
    networks: ['ERC-20', 'Arbitrum', 'Base', 'Optimism'],
    color: '#627EEA',
    category: 'Layer 1',
    priceUsd: 3425.8,
    change24h: 3.62,
    marketCapUsd: 412500000000,
    volume24hUsd: 21800000000,
    sparkline: [3210, 3260, 3240, 3310, 3350, 3330, 3395, 3425],
    sampleAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    networkFeeUsd: 1.85,
  },
  {
    symbol: 'USDT',
    name: 'Tether USD',
    coingeckoId: 'tether',
    network: 'TRC-20',
    networks: ['TRC-20', 'BEP-20', 'ERC-20', 'SOL'],
    color: '#26A17B',
    category: 'Stablecoin',
    priceUsd: 1.0,
    change24h: 0.02,
    marketCapUsd: 138000000000,
    volume24hUsd: 68400000000,
    sparkline: [0.999, 1.0, 1.001, 0.999, 1.0, 1.0, 1.001, 1.0],
    sampleAddress: 'TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL',
    networkFeeUsd: 1.0,
  },
  {
    symbol: 'SOL',
    name: 'Solana',
    coingeckoId: 'solana',
    network: 'Solana',
    networks: ['Solana'],
    color: '#14F195',
    category: 'Layer 1',
    priceUsd: 218.4,
    change24h: 5.41,
    marketCapUsd: 104200000000,
    volume24hUsd: 6950000000,
    sparkline: [198, 202, 205, 203, 210, 214, 212, 218.4],
    sampleAddress: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
    networkFeeUsd: 0.05,
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    coingeckoId: 'usd-coin',
    network: 'ERC-20',
    networks: ['ERC-20', 'Solana', 'Base', 'Polygon'],
    color: '#2775CA',
    category: 'Stablecoin',
    priceUsd: 1.0,
    change24h: -0.01,
    marketCapUsd: 42800000000,
    volume24hUsd: 8200000000,
    sparkline: [1.0, 0.999, 1.0, 1.001, 1.0, 0.999, 1.0, 1.0],
    sampleAddress: '0x8626f6940E2eb28930eFb4CeF49B2d1F2C9C1199',
    networkFeeUsd: 1.1,
  },
  {
    symbol: 'BNB',
    name: 'BNB',
    coingeckoId: 'binancecoin',
    network: 'BEP-20',
    networks: ['BEP-20'],
    color: '#F3BA2F',
    category: 'Layer 1',
    priceUsd: 682.15,
    change24h: 1.78,
    marketCapUsd: 98400000000,
    volume24hUsd: 2450000000,
    sparkline: [658, 665, 661, 670, 675, 672, 679, 682.15],
    sampleAddress: '0x95222290DD7278Aa3Ddd389Cc1E1d165CC4BAfe5',
    networkFeeUsd: 0.05,
  },
  {
    symbol: 'XRP',
    name: 'XRP',
    coingeckoId: 'ripple',
    network: 'Ripple',
    networks: ['Ripple'],
    color: '#00AAE4',
    category: 'Payments',
    priceUsd: 2.38,
    change24h: 4.92,
    marketCapUsd: 136500000000,
    volume24hUsd: 8900000000,
    sparkline: [2.15, 2.21, 2.19, 2.28, 2.31, 2.29, 2.34, 2.38],
    sampleAddress: 'rPT1Sjq2YGrBMTttX4GZHjKu9dyfzbpAYe',
    networkFeeUsd: 0.08,
  },
  {
    symbol: 'TON',
    name: 'Toncoin',
    coingeckoId: 'the-open-network',
    network: 'TON',
    networks: ['TON'],
    color: '#0098EA',
    category: 'Layer 1',
    priceUsd: 5.84,
    change24h: -1.24,
    marketCapUsd: 14800000000,
    volume24hUsd: 420000000,
    sparkline: [6.05, 5.98, 6.01, 5.92, 5.88, 5.91, 5.86, 5.84],
    sampleAddress: 'UQCD39VS5jcptHL8vMjEXrzGaRcCVYto7HUn4bpAOg8xqEBI',
    networkFeeUsd: 0.12,
  },
  {
    symbol: 'ADA',
    name: 'Cardano',
    coingeckoId: 'cardano',
    network: 'Cardano',
    networks: ['Cardano'],
    color: '#0033AD',
    category: 'Layer 1',
    priceUsd: 0.96,
    change24h: 2.15,
    marketCapUsd: 33900000000,
    volume24hUsd: 1350000000,
    sparkline: [0.91, 0.92, 0.93, 0.92, 0.94, 0.95, 0.94, 0.96],
    sampleAddress: 'addr1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    networkFeeUsd: 0.2,
  },
  {
    symbol: 'TRX',
    name: 'TRON',
    coingeckoId: 'tron',
    network: 'TRC-20',
    networks: ['TRC-20'],
    color: '#FF0013',
    category: 'Payments',
    priceUsd: 0.254,
    change24h: 1.42,
    marketCapUsd: 21900000000,
    volume24hUsd: 1120000000,
    sparkline: [0.244, 0.247, 0.246, 0.249, 0.251, 0.25, 0.252, 0.254],
    sampleAddress: 'TJCnKsPa7y5okkXvQAidZBzqx3QyQ6sxMW',
    networkFeeUsd: 0.05,
  },
  {
    symbol: 'LTC',
    name: 'Litecoin',
    coingeckoId: 'litecoin',
    network: 'Litecoin',
    networks: ['Litecoin'],
    color: '#345D9D',
    category: 'Payments',
    priceUsd: 112.6,
    change24h: -0.68,
    marketCapUsd: 8480000000,
    volume24hUsd: 740000000,
    sparkline: [115, 114.2, 114.8, 113.5, 113.1, 113.8, 112.9, 112.6],
    sampleAddress: 'ltc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
    networkFeeUsd: 0.05,
  },
  {
    symbol: 'LINK',
    name: 'Chainlink',
    coingeckoId: 'chainlink',
    network: 'ERC-20',
    networks: ['ERC-20', 'Arbitrum'],
    color: '#2A5ADA',
    category: 'DeFi',
    priceUsd: 21.75,
    change24h: 6.18,
    marketCapUsd: 13650000000,
    volume24hUsd: 890000000,
    sparkline: [19.4, 19.9, 20.1, 20.4, 20.8, 21.2, 21.4, 21.75],
    sampleAddress: '0x5A98FcBEA516Cf06857215779Fd812CA3beF1B32',
    networkFeeUsd: 1.5,
  },
  {
    symbol: 'AVAX',
    name: 'Avalanche',
    coingeckoId: 'avalanche-2',
    network: 'C-Chain',
    networks: ['C-Chain'],
    color: '#E84142',
    category: 'DeFi',
    priceUsd: 42.3,
    change24h: 3.12,
    marketCapUsd: 17300000000,
    volume24hUsd: 670000000,
    sparkline: [39.8, 40.2, 40.5, 41.1, 40.9, 41.6, 42.0, 42.3],
    sampleAddress: '0x2f87990B62dB8C68081e468a2538C30467C2383D',
    networkFeeUsd: 0.15,
  },
  {
    symbol: 'DOGE',
    name: 'Dogecoin',
    coingeckoId: 'dogecoin',
    network: 'Dogecoin',
    networks: ['Dogecoin'],
    color: '#C2A633',
    category: 'Payments',
    priceUsd: 0.382,
    change24h: 4.05,
    marketCapUsd: 56200000000,
    volume24hUsd: 4100000000,
    sparkline: [0.355, 0.362, 0.36, 0.368, 0.372, 0.375, 0.379, 0.382],
    sampleAddress: 'DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L',
    networkFeeUsd: 0.15,
  },
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  {
    id: 'card',
    name: 'Visa / Mastercard',
    subtitle: '3D Secure Instant Checkout',
    feePercent: 0,
    speed: '~2-4 mins',
    badge: 'Most Popular',
    supportsSell: true,
  },
  {
    id: 'apple_pay',
    name: 'Apple Pay',
    subtitle: '1-Tap Biometric Checkout',
    feePercent: 0,
    speed: '~2 mins',
    supportsSell: false,
  },
  {
    id: 'google_pay',
    name: 'Google Pay',
    subtitle: 'Fast Express Checkout',
    feePercent: 0,
    speed: '~2 mins',
    supportsSell: false,
  },
  {
    id: 'sepa',
    name: 'SEPA Instant',
    subtitle: 'European Bank Transfer',
    feePercent: 0,
    speed: '~5-15 mins',
    badge: '0% Fee',
    supportsSell: true,
  },
  {
    id: 'bank_wire',
    name: 'Bank Wire / Local',
    subtitle: 'High-Limit Settlement',
    feePercent: 0,
    speed: '~15-30 mins',
    supportsSell: true,
  },
  {
    id: 'upi',
    name: 'UPI Instant',
    subtitle: 'GPay, PhonePe, Paytm, BHIM',
    feePercent: 0,
    speed: '~1-2 mins',
    badge: 'Instant UPI',
    supportsSell: true,
  },
];

export const TRUST_REVIEWS = [
  {
    name: 'Marcus Lindqvist',
    location: 'Stockholm, SE',
    rating: 5,
    date: '2 days ago',
    title: 'Fastest BTC purchase with SEPA',
    text: 'Verified my account in under 4 minutes and received Bitcoin straight to my hardware wallet. The rate matched the preview down to the cent.',
  },
  {
    name: 'Priya Sharma',
    location: 'London, UK',
    rating: 5,
    date: '5 days ago',
    title: 'Clean UI and instant Apple Pay',
    text: 'I use SwitchCrypto whenever I need USDT on TRC-20 quickly. No complicated order books — just pick the amount, paste the address, and pay.',
  },
  {
    name: 'Daniel Weber',
    location: 'Berlin, DE',
    rating: 5,
    date: '1 week ago',
    title: 'Reliable for both buying & swapping',
    text: 'Swapped ETH to SOL in less than 6 minutes. Live fee transparency before checkout is why I keep coming back.',
  },
];

export interface GuideArticle {
  id: string;
  tag: string;
  readTime: string;
  title: string;
  summary: string;
  content: string[];
}

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    id: 'buy-bitcoin-card',
    tag: 'Beginner Guide',
    readTime: '4 min read',
    title: 'How to Buy Bitcoin Instantly with Visa, Mastercard or Apple Pay',
    summary:
      'Step-by-step walkthrough for purchasing BTC directly into your non-custodial wallet with 3D Secure verification.',
    content: [
      'Buying Bitcoin does not require navigating complex trading order books. With an instant fiat-to-crypto gateway like SwitchCrypto, you select your fiat currency (USD, EUR, GBP, INR, AED) and enter the amount you want to spend.',
      'Next, choose your preferred payout network and paste your personal non-custodial wallet address (for example, a Ledger, Trezor, Trust Wallet, or Phantom address). Always verify the first and last 4 characters of your address.',
      'Complete payment using 3D Secure Visa/Mastercard, Apple Pay, Google Pay, or SEPA Instant. Once authorized, your crypto is dispatched automatically on-chain within minutes with a live transaction hash.',
    ],
  },
  {
    id: 'non-custodial-wallets',
    tag: 'Security',
    readTime: '5 min read',
    title: 'Non-Custodial vs Custodial Exchanges: Why Direct Delivery Matters',
    summary:
      'Learn why receiving coins directly into a wallet you control eliminates counterparty risk and withdrawal delays.',
    content: [
      'Traditional centralized exchanges hold your funds in pooled custodial accounts until you manually withdraw them. That creates counterparty risk and extra withdrawal queues.',
      'SwitchCrypto operates as a non-custodial instant exchange: your newly purchased or swapped assets are sent directly to your specified wallet address immediately after settlement.',
      'Always store your seed phrase offline, enable hardware wallet confirmation for large balances, and select the matching network (such as TRC-20 vs ERC-20 for USDT) before confirming any transaction.',
    ],
  },
  {
    id: 'sepa-vs-card',
    tag: 'Fee Optimization',
    readTime: '3 min read',
    title: 'SEPA Instant vs Debit Card: Choosing the Best Payment Rail',
    summary:
      'Compare processing speeds, limits, and fee percentages across European SEPA transfers and global card rails.',
    content: [
      'Debit/credit cards, Apple Pay, and Google Pay offer near-instant authorization in 1–3 minutes, making them ideal when you want immediate execution during market moves.',
      'For larger orders in EUR or recurring allocations, SEPA Instant reduces service fees to as low as 0.9% while still settling within minutes at participating European banks.',
      'You can preview the exact exchange rate, service fee, and estimated network fee transparently inside the SwitchCrypto widget before confirming.',
    ],
  },
];

export const FAQ_ITEMS = [
  {
    q: 'How fast do I receive my cryptocurrency after payment?',
    a: 'Most card, Apple Pay, and Google Pay purchases are processed and broadcast on-chain within 2 to 5 minutes. SEPA Instant transfers typically settle within 5 to 15 minutes depending on your bank.',
  },
  {
    q: 'Do I need to keep my funds on SwitchCrypto?',
    a: 'No. SwitchCrypto is a non-custodial exchange platform. Purchased or swapped cryptocurrencies are delivered straight to your personal external wallet address.',
  },
  {
    q: 'Are there any hidden fees beyond the widget preview?',
    a: 'Zero hidden fees. Service & processing fees are 0%, and the widget displays the live exchange rate and real blockchain network fee (e.g., BEP-20 or TRC-20) before you proceed.',
  },
  {
    q: 'Which payment methods and countries are supported?',
    a: 'SwitchCrypto supports Visa, Mastercard, Apple Pay, Google Pay, SEPA Instant, and Bank Wire across 180+ countries with multi-currency support including USD, EUR, GBP, INR, AED, and CAD.',
  },
  {
    q: 'How does crypto-to-crypto Swap work?',
    a: 'Switch to the Swap tab, choose the cryptocurrency you want to send and the one you want to receive, enter your destination wallet address, and send your deposit to the generated one-time deposit address. The swapped coins arrive automatically after network confirmation.',
  },
];
