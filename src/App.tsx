import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Globe2, ShieldCheck, Star, Zap } from 'lucide-react';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AuthModal } from './components/AuthModal';
import { CheckoutModal } from './components/CheckoutModal';
import { ConverterSection } from './components/ConverterSection';
import { type CheckoutDraft, ExchangeWidget } from './components/ExchangeWidget';
import { HelpChatWidget } from './components/HelpChatWidget';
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
    supportTickets,
    mySupportTicket,
    settings,
    telegramSecrets,
    isAdmin,
    isLoggedIn,
    userEmail,
    adminEmail,
    createOrder,
    uploadProof,
    cancelOrder,
    fileAppeal,
    sendChatMessage,
    updateEscrowControl,
    updateOrderStatus,
    deleteOrder,
    sendSupportMessage,
    resetSupportTicket,
    replySupportTicket,
    deleteSupportTicket,
    updateSettings,
    saveTelegramSecrets,
    userGoogleSignIn,
    userSignIn,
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

  const activeNotificationCount = useMemo(
    () =>
      orders.filter(
        (o) => o.status !== 'completed' && o.status !== 'cancelled'
      ).length,
    [orders]
  );

  // Keep mobile/browser hardware Back button inside open Checkout/Auth/Orders overlays
  const hasOverlayOpen = Boolean(
    checkoutDraft || activeOrder || authModalMode || ordersOpen
  );
  const hasOverlayOpenRef = useRef(hasOverlayOpen);
  hasOverlayOpenRef.current = hasOverlayOpen;
  const overlayHistoryPushedRef = useRef(false);
  const closingViaPopstateRef = useRef(false);

  useEffect(() => {
    const onOverlayPopState = () => {
      if (hasOverlayOpenRef.current) {
        closingViaPopstateRef.current = true;
        overlayHistoryPushedRef.current = false;
        setCheckoutDraft(null);
        setActiveOrderId(null);
        setAuthModalMode(null);
        setAuthNotice(undefined);
        setPendingDraft(null);
        setOrdersOpen(false);
      }
    };
    window.addEventListener('popstate', onOverlayPopState);
    return () => window.removeEventListener('popstate', onOverlayPopState);
  }, []);

  useEffect(() => {
    if (isAdminRoute) return;
    if (hasOverlayOpen) {
      if (!overlayHistoryPushedRef.current) {
        window.history.pushState({ switchCryptoModal: true }, '');
        overlayHistoryPushedRef.current = true;
      }
    } else if (closingViaPopstateRef.current) {
      closingViaPopstateRef.current = false;
      overlayHistoryPushedRef.current = false;
    } else if (overlayHistoryPushedRef.current) {
      overlayHistoryPushedRef.current = false;
      if (window.history.state?.switchCryptoModal) {
        window.history.back();
      }
    }
  }, [hasOverlayOpen, isAdminRoute]);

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
        supportTickets={supportTickets}
        settings={settings}
        telegramSecrets={telegramSecrets}
        onAdminSignIn={userSignIn}
        onAdminResetPassword={userResetPassword}
        onAdminSignOut={userSignOut}
        onUpdateStatus={updateOrderStatus}
        onDeleteOrder={deleteOrder}
        onUpdateEscrow={updateEscrowControl}
        onSendChat={sendChatMessage}
        onReplySupport={replySupportTicket}
        onDeleteSupport={deleteSupportTicket}
        onSaveSettings={updateSettings}
        onSaveTelegramSecrets={saveTelegramSecrets}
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
        orderCount={activeNotificationCount}
        userEmail={userEmail}
        onLogout={userSignOut}
        language={language}
        onChangeLanguage={setLanguage}
      />

      {/* Hero Section */}
      <main>
        <section className="relative overflow-hidden pt-10 pb-16 sm:pt-16 sm:pb-24">
          {/* Background Fintech Grid + Radial Mesh */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="bg-fintech-grid absolute inset-0 opacity-75 dark:opacity-100" />
            <div className="absolute -top-40 left-1/4 h-[540px] w-[540px] rounded-full bg-[#5D5FEF]/22 dark:bg-[#5D5FEF]/25 blur-[145px]" />
            <div className="absolute top-20 right-1/6 h-[420px] w-[420px] rounded-full bg-[#10B981]/10 dark:bg-[#8B7BFF]/16 blur-[130px]" />
          </div>

          <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Hero Left Content */}
              <div className="lg:col-span-6 space-y-6">
                {/* Trust Badges */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 backdrop-blur-sm">
                    <Star className="h-3.5 w-3.5 fill-emerald-500 text-emerald-500" />
                    4.8 Trustpilot • 2,400+ Reviews
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#5D5FEF]/30 bg-[#5D5FEF]/10 px-3.5 py-1.5 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF] backdrop-blur-sm">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Non-Custodial P2P Escrow
                  </div>
                </div>

                {/* Headline */}
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[58px] font-extrabold tracking-tight leading-[1.06] text-[#04020D] dark:text-white">
                  Buy, Sell & Swap{' '}
                  <span className="bg-gradient-to-r from-[#5D5FEF] via-[#8B7BFF] to-[#10B981] bg-clip-text text-transparent">
                    Crypto Instantly
                  </span>
                </h1>

                <p className="text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
                  The fastest fiat-to-crypto gateway. Purchase Bitcoin, Ethereum, USDT, and 14+ top assets using Visa, Mastercard, UPI, Apple Pay, Google Pay, or SEPA with direct delivery to your wallet.
                </p>

                {/* Payment Method Badges */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/12 bg-white/90 dark:bg-white/[0.05] px-3 py-1.5 text-xs font-extrabold tracking-wide text-[#1A1F71] dark:text-white shadow-sm">
                    VISA
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/12 bg-white/90 dark:bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm">
                    <span className="inline-flex -space-x-1.5">
                      <span className="h-3 w-3 rounded-full bg-[#EB001B]" />
                      <span className="h-3 w-3 rounded-full bg-[#F79E1B]/90" />
                    </span>
                    Mastercard
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 shadow-sm">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    UPI Instant
                  </span>
                  {['Apple Pay', 'Google Pay', 'SEPA Instant'].map((badge) => (
                    <span
                      key={badge}
                      className="rounded-xl border border-black/10 dark:border-white/12 bg-white/90 dark:bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-sm"
                    >
                      {badge}
                    </span>
                  ))}
                </div>

                {/* Key Highlights Cards */}
                <div className="grid grid-cols-3 gap-3 pt-2 max-w-lg">
                  <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white/75 dark:bg-white/[0.03] backdrop-blur-md p-3.5 shadow-sm">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <Zap className="h-3.5 w-3.5 text-[#5D5FEF]" />
                      Delivery
                    </div>
                    <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-[#04020D] dark:text-white">
                      ~3 Mins
                    </div>
                  </div>
                  <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white/75 dark:bg-white/[0.03] backdrop-blur-md p-3.5 shadow-sm">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <Globe2 className="h-3.5 w-3.5 text-[#5D5FEF]" />
                      Coverage
                    </div>
                    <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-[#04020D] dark:text-white">
                      180+ Nations
                    </div>
                  </div>
                  <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white/75 dark:bg-white/[0.03] backdrop-blur-md p-3.5 shadow-sm">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      Hidden Fees
                    </div>
                    <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-emerald-500">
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
                  usdtTiers={settings.usdtTiers}
                  isLoggedIn={isLoggedIn}
                  selectedCryptoSymbol={selectedCrypto}
                  onSelectCryptoSymbol={setSelectedCrypto}
                  onProceedCheckout={(draft) => {
                    setActiveOrderId(null);
                    if (!isLoggedIn) {
                      setPendingDraft(draft);
                      setAuthNotice(
                        'Please Sign In with Google to continue your order.'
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
        onCancelOrder={cancelOrder}
        onFileAppeal={fileAppeal}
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
        onGoogleSignIn={userGoogleSignIn}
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
          setOrdersOpen(false);
          setCheckoutDraft(null);
          setActiveOrderId(id);
        }}
      />
      <HelpChatWidget
        ticket={mySupportTicket}
        userEmail={userEmail}
        onSendMessage={sendSupportMessage}
        onResetTicket={resetSupportTicket}
      />
    </div>
  );
}

export default App;
