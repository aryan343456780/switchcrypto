import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Globe2, ShieldCheck, Star, Zap } from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AuthModal } from './components/AuthModal';
import { CheckoutModal } from './components/CheckoutModal';
import { ConverterSection } from './components/ConverterSection';
import { type CheckoutDraft, ExchangeWidget } from './components/ExchangeWidget';
import {
  FeaturesAndReviewsSection,
  Footer,
  GuidesAndFaqSection,
  HowItWorksSection,
} from './components/LandingSections';
import { LiveTickerBar, MarketPricesSection } from './components/MarketPricesSection';
import { type ExchangeMode, Navbar } from './components/Navbar';
import { OrdersDrawer } from './components/OrdersDrawer';
import type { OrderRecord } from './data/currencies';
import { useMarketPrices } from './hooks/useMarketPrices';
import { useP2PStore } from './hooks/useP2PStore';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [mode, setMode] = useState<ExchangeMode>('buy');
  const [selectedCrypto, setSelectedCrypto] = useState('BTC');
  const [language, setLanguage] = useState('EN');
  const [checkoutDraft, setCheckoutDraft] = useState<CheckoutDraft | null>(null);
  const [pendingDraft, setPendingDraft] = useState<CheckoutDraft | null>(null);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'signin' | 'signup' | null>(null);
  const [authNotice, setAuthNotice] = useState<string | undefined>(undefined);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [isAdminRoute, setIsAdminRoute] = useState(() =>
    window.location.pathname === '/admin' || window.location.hash === '#admin'
  );

  const { assets, fiatRates, isLive, refresh } = useMarketPrices();
  const {
    orders,
    settings,
    isAdmin,
    isLoggedIn,
    userEmail,
    adminEmail,
    createOrder,
    uploadProof,
    sendChatMessage,
    updateOrderStatus,
    updateSettings,
    userSignIn,
    userSignUp,
    userResetPassword,
    userSignOut,
  } = useP2PStore();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const syncRoute = () => {
      setIsAdminRoute(
        window.location.pathname === '/admin' || window.location.hash === '#admin'
      );
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === activeOrderId) || null,
    [orders, activeOrderId]
  );

  if (isAdminRoute) {
    return (
      <AdminPanelModal
        open={true}
        standalone
        isAdmin={isAdmin}
        adminEmail={adminEmail}
        onClose={() => {
          window.history.pushState(null, '', '/');
          setIsAdminRoute(false);
        }}
        orders={orders}
        settings={settings}
        onAdminSignIn={userSignIn}
        onAdminResetPassword={userResetPassword}
        onAdminSignOut={userSignOut}
        onUpdateStatus={updateOrderStatus}
        onSendChat={sendChatMessage}
        onSaveSettings={updateSettings}
      />
    );
  }

  const handleQuickAction = (symbol: string, targetMode: ExchangeMode) => {
    setSelectedCrypto(symbol);
    setMode(targetMode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateOrder = async (order: OrderRecord) => {
    const created = await createOrder(order);
    setCheckoutDraft(null);
    setActiveOrderId(created.id);
    return created;
  };

  return (
    <div id="top" className="min-h-screen bg-[#F7F7FA] dark:bg-[#04020D] text-[#04020D] dark:text-white transition-colors">
      <Navbar
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        activeMode={mode}
        onSelectMode={setMode}
        onOpenAuth={(m) => {
          setAuthNotice(undefined);
          setAuthModalMode(m);
        }}
        onOpenOrders={() => setOrdersOpen(true)}
        orderCount={orders.length}
        userEmail={userEmail}
        onLogout={userSignOut}
        language={language}
        onChangeLanguage={setLanguage}
      />

      {/* Hero Section */}
      <main>
        <section className="relative overflow-hidden pt-10 pb-16 sm:pt-16 sm:pb-24">
          {/* Background Radial Mesh */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full bg-[#5D5FEF]/20 dark:bg-[#5D5FEF]/22 blur-[140px]" />
            <div className="absolute top-20 right-1/6 h-[400px] w-[400px] rounded-full bg-[#C5B5FF]/20 dark:bg-[#8B7BFF]/15 blur-[130px]" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Hero Left Content */}
              <div className="lg:col-span-6 space-y-6">
                {/* Trust Badges */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <Star className="h-3.5 w-3.5 fill-emerald-500 text-emerald-500" />
                    4.8 Trustpilot • 2,400+ Reviews
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5D5FEF]/30 bg-[#5D5FEF]/10 px-3 py-1 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Licensed Non-Custodial Gateway
                  </div>
                </div>

                {/* Headline */}
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.08] text-[#04020D] dark:text-white">
                  Buy, Sell & Swap{' '}
                  <span className="bg-gradient-to-r from-[#5D5FEF] via-[#837DFF] to-[#C5B5FF] bg-clip-text text-transparent">
                    Crypto Instantly
                  </span>
                </h1>

                <p className="text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                  The fastest fiat-to-crypto gateway. Purchase Bitcoin, Ethereum, USDT, and 14+ top assets using Visa, Mastercard, UPI, Apple Pay, Google Pay, or SEPA with direct delivery to your wallet.
                </p>

                {/* Payment Method Badges */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {['VISA', 'Mastercard', 'UPI', 'Apple Pay', 'Google Pay', 'SEPA Instant'].map(
                    (badge) => (
                      <span
                        key={badge}
                        className="rounded-xl border border-black/10 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm"
                      >
                        {badge}
                      </span>
                    )
                  )}
                </div>

                {/* Key Highlights */}
                <div className="grid grid-cols-3 gap-4 pt-4 border-t border-black/8 dark:border-white/10 max-w-lg">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Zap className="h-3.5 w-3.5 text-[#5D5FEF]" />
                      Delivery
                    </div>
                    <div className="mt-1 font-display text-xl font-extrabold text-[#04020D] dark:text-white">
                      ~3 Mins
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Globe2 className="h-3.5 w-3.5 text-[#5D5FEF]" />
                      Coverage
                    </div>
                    <div className="mt-1 font-display text-xl font-extrabold text-[#04020D] dark:text-white">
                      180+ Countries
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      Hidden Fees
                    </div>
                    <div className="mt-1 font-display text-xl font-extrabold text-[#04020D] dark:text-white">
                      0%
                    </div>
                  </div>
                </div>
              </div>

              {/* Hero Right: Switchere Core Widget */}
              <div className="lg:col-span-6">
                <ExchangeWidget
                  mode={mode}
                  onModeChange={setMode}
                  assets={assets}
                  fiatRates={fiatRates}
                  rateBelow2L={settings.rateBelow2L}
                  rateAbove2L={settings.rateAbove2L}
                  isLoggedIn={isLoggedIn}
                  selectedCryptoSymbol={selectedCrypto}
                  onSelectCryptoSymbol={setSelectedCrypto}
                  onProceedCheckout={(draft) => {
                    setActiveOrderId(null);
                    if (!isLoggedIn) {
                      setPendingDraft(draft);
                      setAuthNotice(
                        'Please Sign In or Create an Account to continue your order.'
                      );
                      setAuthModalMode('signin');
                      return;
                    }
                    setCheckoutDraft(draft);
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Live Scrolling Market Ticker */}
        <LiveTickerBar assets={assets} onQuickAction={handleQuickAction} />

        {/* Live Market Prices Table */}
        <MarketPricesSection
          assets={assets}
          isLive={isLive}
          onRefresh={refresh}
          onQuickAction={handleQuickAction}
        />

        {/* How It Works */}
        <HowItWorksSection
          onStartExchange={(m) => {
            setMode(m);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {/* Quick Crypto Converter */}
        <ConverterSection
          assets={assets}
          fiatRates={fiatRates}
          onLoadInWidget={handleQuickAction}
        />

        {/* Features & Reviews */}
        <FeaturesAndReviewsSection />

        {/* Guides & FAQ */}
        <GuidesAndFaqSection />
      </main>

      <Footer onSelectMode={setMode} />

      {/* Modals & Drawers */}
      <CheckoutModal
        draft={checkoutDraft}
        activeOrder={activeOrder}
        settings={settings}
        onClose={() => {
          setCheckoutDraft(null);
          setActiveOrderId(null);
        }}
        onCreateOrder={handleCreateOrder}
        onUploadProof={uploadProof}
        onSendChat={sendChatMessage}
      />
      <AuthModal
        mode={authModalMode}
        notice={authNotice}
        onClose={() => {
          setAuthModalMode(null);
          setAuthNotice(undefined);
          setPendingDraft(null);
        }}
        onSignIn={userSignIn}
        onSignUp={userSignUp}
        onResetPassword={userResetPassword}
        onSuccess={() => {
          setAuthModalMode(null);
          setAuthNotice(undefined);
          if (pendingDraft) {
            setCheckoutDraft(pendingDraft);
            setPendingDraft(null);
          }
        }}
      />
      <OrdersDrawer
        open={ordersOpen}
        onClose={() => setOrdersOpen(false)}
        orders={orders}
        onSelectOrder={(id) => {
          setCheckoutDraft(null);
          setActiveOrderId(id);
        }}
      />
    </div>
  );
}

export default App;
