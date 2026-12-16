import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BellRing,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  LogOut,
  Mail,
  MessageSquare,
  QrCode,
  Save,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  DEFAULT_USDT_TIERS,
  USDT_TIER_BANDS,
  type EscrowStatus,
  type OrderRecord,
  type OrderStatus,
  type P2PSettings,
  type SupportTicket,
} from '../data/currencies';
import { compressImageFile } from '../utils/imageUtils';
import {
  AI_APPS_SCRIPT_TEMPLATE,
  generateAiDeskReply,
} from '../utils/aiDeskResponder';
import {
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  formatOrderTelegramText,
  sendDirectTelegramMessage,
  sendTelegramWebhook,
} from '../utils/telegramNotify';
import { OrderChatBox } from './OrderChatBox';

interface AdminPanelModalProps {
  open: boolean;
  standalone?: boolean;
  isAdmin: boolean;
  adminEmail: string | null;
  onClose: () => void;
  orders: OrderRecord[];
  supportTickets: SupportTicket[];
  settings: P2PSettings;
  telegramSecrets: { botToken: string; chatId: string };
  onAdminSignIn: (email: string, password: string) => Promise<void>;
  onAdminResetPassword: (email: string) => Promise<void>;
  onAdminSignOut: () => Promise<void>;
  onUpdateStatus: (
    orderId: string,
    status: OrderStatus,
    txHash?: string,
    adminNote?: string
  ) => Promise<void>;
  onDeleteOrder: (orderId: string) => Promise<void>;
  onUpdateEscrow: (
    orderId: string,
    escrowStatus: EscrowStatus,
    escrowMessage?: string
  ) => Promise<void>;
  onSendChat: (
    orderId: string,
    sender: 'user' | 'admin' | 'escrow',
    text: string,
    image?: string
  ) => Promise<void>;
  onReplySupport: (
    ticketId: string,
    text: string,
    status?: 'open' | 'resolved'
  ) => Promise<void>;
  onDeleteSupport: (ticketId: string) => Promise<void>;
  onSaveSettings: (next: P2PSettings) => Promise<void>;
  onSaveTelegramSecrets: (botToken: string, chatId: string) => Promise<void>;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  standalone = false,
  isAdmin,
  adminEmail,
  onClose,
  orders,
  supportTickets,
  settings,
  telegramSecrets,
  onAdminSignIn,
  onAdminResetPassword,
  onAdminSignOut,
  onUpdateStatus,
  onDeleteOrder,
  onUpdateEscrow,
  onSendChat,
  onReplySupport,
  onDeleteSupport,
  onSaveSettings,
  onSaveTelegramSecrets,
}) => {
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<'orders' | 'support' | 'settings'>('orders');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [supportReplyInput, setSupportReplyInput] = useState('');
  const [supportBusy, setSupportBusy] = useState(false);
  const [viewMode, setViewMode] = useState<'orders' | 'customers'>('orders');
  const [selectedCustomerKey, setSelectedCustomerKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [txHashInput, setTxHashInput] = useState('');
  const [rejectNote, setRejectNote] = useState('');
  const [escrowMessageInput, setEscrowMessageInput] = useState('');
  const [escrowBusy, setEscrowBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [copiedWallet, setCopiedWallet] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [formSettings, setFormSettings] = useState<P2PSettings>(settings);
  const [botTokenInput, setBotTokenInput] = useState(telegramSecrets.botToken);
  const [chatIdInput, setChatIdInput] = useState(telegramSecrets.chatId);
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedAiScript, setCopiedAiScript] = useState(false);
  const [aiTestInput, setAiTestInput] = useState('upi payment kiya usdt kab milega?');
  const [aiTestReply, setAiTestReply] = useState('');
  const [aiTesting, setAiTesting] = useState(false);
  const [tgTestStatus, setTgTestStatus] = useState<string>('');
  const [tgTesting, setTgTesting] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    setFormSettings(settings);
  }, [settings]);

  useEffect(() => {
    setBotTokenInput(telegramSecrets.botToken);
    setChatIdInput(telegramSecrets.chatId);
  }, [telegramSecrets.botToken, telegramSecrets.chatId]);

  const filteredOrders = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const customerGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        label: string;
        subLabel: string;
        orders: OrderRecord[];
        pendingCount: number;
        completedCount: number;
      }
    >();
    for (const ord of orders) {
      const key = ord.buyerEmail?.trim() || ord.buyerUid || 'guest';
      const existing = map.get(key);
      const isPending =
        ord.status === 'awaiting_payment' ||
        ord.status === 'verifying' ||
        ord.status === 'appealed' ||
        ord.status === 'rejected';
      const isDone = ord.status === 'completed';
      if (existing) {
        existing.orders.push(ord);
        if (isPending) existing.pendingCount += 1;
        if (isDone) existing.completedCount += 1;
      } else {
        map.set(key, {
          key,
          label: ord.buyerEmail?.trim() || `User ${ord.buyerUid?.slice(0, 8) || 'Guest'}`,
          subLabel: ord.buyerName?.trim() || (ord.buyerUid ? `UID: ${ord.buyerUid.slice(0, 10)}` : ''),
          orders: [ord],
          pendingCount: isPending ? 1 : 0,
          completedCount: isDone ? 1 : 0,
        });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => (b.orders[0]?.createdAtMs || 0) - (a.orders[0]?.createdAtMs || 0)
    );
  }, [orders]);

  const selectedOrder = useMemo(() => {
    if (!selectedOrderId) return null;
    return orders.find((o) => o.id === selectedOrderId) || null;
  }, [orders, selectedOrderId]);

  useEffect(() => {
    if (selectedOrder) {
      setTxHashInput(selectedOrder.txHash || '');
      setRejectNote(selectedOrder.adminNote || '');
      setConfirmDeleteId(null);
    }
  }, [selectedOrder?.id]);

  const selectedTicket = useMemo(() => {
    return (
      supportTickets.find((t) => t.id === selectedTicketId) ||
      supportTickets[0] ||
      null
    );
  }, [supportTickets, selectedTicketId]);

  if (!open) return null;

  const verifyingCount = orders.filter((o) => o.status === 'verifying').length;
  const openSupportCount = supportTickets.filter((t) => t.status === 'open').length;
  const appealedCount = orders.filter((o) => o.status === 'appealed').length;
  const completedCount = orders.filter((o) => o.status === 'completed').length;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setResetSent(false);
    setAuthBusy(true);
    try {
      await onAdminSignIn(emailInput, passwordInput);
      setPasswordInput('');
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/user-not-found' || code === 'auth/invalid-credential') {
        setAuthError('Invalid email or password. Please check and try again.');
      } else {
        setAuthError(err?.message || 'Authentication failed.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleResetPassword = async () => {
    setAuthError('');
    setResetSent(false);
    if (!emailInput.trim()) {
      setAuthError('Please enter your admin email address first.');
      return;
    }
    try {
      await onAdminResetPassword(emailInput);
      setResetSent(true);
    } catch (err: any) {
      setAuthError(err?.message || 'Failed to send reset email.');
    }
  };

  const handleCopyWallet = (addr: string) => {
    navigator.clipboard?.writeText(addr);
    setCopiedWallet(true);
    setTimeout(() => setCopiedWallet(false), 1500);
  };

  const handleGenerateTxHash = () => {
    const hash = `0x${Array.from({ length: 40 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join('')}`;
    setTxHashInput(hash);
  };

  const handleApproveOrder = async () => {
    if (!selectedOrder) return;
    const finalHash =
      txHashInput.trim() ||
      `0x${Array.from({ length: 40 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join('')}`;
    await onUpdateStatus(selectedOrder.id, 'completed', finalHash);
    setTxHashInput(finalHash);
  };

  const handleRejectOrder = async () => {
    if (!selectedOrder) return;
    await onUpdateStatus(
      selectedOrder.id,
      'rejected',
      undefined,
      rejectNote.trim() || 'Payment proof unclear or not received yet.'
    );
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    try {
      await onSaveSettings(formSettings);
      await onSaveTelegramSecrets(botTokenInput, chatIdInput);
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 2500);
    } catch (err: any) {
      setSaveError(err?.message || 'Failed to save settings. Please retry.');
    }
  };

  const handleTestTelegram = async () => {
    setTgTestStatus('');
    setTgTesting(true);
    try {
      const testText = formatOrderTelegramText('test');
      if (formSettings.telegramWebhookUrl?.trim()) {
        await sendTelegramWebhook(
          formSettings.telegramWebhookUrl,
          'test',
          testText
        );
        setTgTestStatus('Test alert sent via 24/7 Webhook URL! Check your Telegram.');
      } else if (botTokenInput.trim() && chatIdInput.trim()) {
        await sendDirectTelegramMessage(botTokenInput, chatIdInput, testText);
        setTgTestStatus('Test alert sent directly to your Telegram Bot!');
      } else {
        setTgTestStatus('Please enter either a 24/7 Webhook URL OR Bot Token + Chat ID first.');
      }
    } catch (err: any) {
      setTgTestStatus(err?.message || 'Failed to send test alert.');
    } finally {
      setTgTesting(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSaveError('');
    try {
      const dataUrl = await compressImageFile(file, 720);
      setFormSettings((s) => ({ ...s, upiQrImage: dataUrl }));
    } catch {
      setSaveError('Invalid QR image file. Please select a PNG or JPG image.');
    }
    e.target.value = '';
  };

  return (
    <div
      className={
        standalone
          ? 'min-h-screen bg-[#F7F7FA] dark:bg-[#04020D] p-3 sm:p-6'
          : 'fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-md p-3 pt-4 sm:p-5 overflow-y-auto'
      }
    >
      <div
        className={`w-full max-w-6xl rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#0E0D18] p-5 sm:p-6 shadow-2xl ${
          standalone ? 'mx-auto my-2' : 'my-auto'
        }`}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#5D5FEF] text-white shadow-lg shadow-[#5D5FEF]/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#04020D] dark:text-white">
                Admin Panel — P2P Verification & Payouts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isAdmin && adminEmail
                  ? `Signed in as ${adminEmail}`
                  : 'Protected Administrator Console'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <>
                <div className="flex rounded-xl bg-[#F1F2F8] dark:bg-white/[0.05] p-1">
                  <button
                    onClick={() => setTab('orders')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      tab === 'orders'
                        ? 'bg-[#5D5FEF] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Orders ({orders.length})
                  </button>
                  <button
                    onClick={() => setTab('support')}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      tab === 'support'
                        ? 'bg-[#5D5FEF] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Help Chats ({openSupportCount > 0 ? `${openSupportCount} open` : supportTickets.length})
                  </button>
                  <button
                    onClick={() => setTab('settings')}
                    className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      tab === 'settings'
                        ? 'bg-[#5D5FEF] text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Settings className="h-3.5 w-3.5" />
                    UPI & Rates
                  </button>
                </div>
                <button
                  onClick={onAdminSignOut}
                  className="inline-flex items-center gap-1 rounded-xl border border-black/10 dark:border-white/10 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer flex items-center gap-1"
            >
              {standalone ? '← Back to Exchange' : <X className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Firebase Auth Gate */}
        {!isAdmin ? (
          <div className="mx-auto max-w-sm py-10 space-y-5">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5D5FEF]/15 text-[#5D5FEF]">
                <KeyRound className="h-7 w-7" />
              </div>
              <h4 className="font-display text-lg font-bold text-[#04020D] dark:text-white">
                Administrator Sign In
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sign in with your authorized administrator credentials.
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3" autoComplete="off">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Admin Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="off"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Enter admin email"
                  className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-[#F7F8FC] dark:bg-white/[0.04] px-4 py-2.5 text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-semibold text-slate-500">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={handleResetPassword}
                    className="text-[11px] font-semibold text-[#5D5FEF] dark:text-[#C5B5FF] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-[#F7F8FC] dark:bg-white/[0.04] px-4 py-2.5 text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                />
              </div>

              {authError && (
                <p className="text-xs text-rose-500 font-semibold">{authError}</p>
              )}

              {resetSent && (
                <p className="text-xs text-emerald-500 font-semibold">
                  If this account is authorized, a password reset email has been sent.
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-2xl bg-[#5D5FEF] hover:bg-[#6E70FF] disabled:opacity-50 py-3 text-sm font-bold text-white cursor-pointer"
              >
                {authBusy ? 'Signing in...' : 'Sign In to Admin Panel'}
              </button>
            </form>
          </div>
        ) : tab === 'settings' ? (
          /* Settings Tab */
          <form onSubmit={handleSaveSettings} className="mx-auto max-w-lg py-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Your Receiving UPI ID (VPA)
              </label>
              <input
                type="text"
                required
                value={formSettings.upiId}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, upiId: e.target.value }))
                }
                className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-[#F7F8FC] dark:bg-white/[0.03] px-4 py-3 font-mono-num text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Merchant Display Name
              </label>
              <input
                type="text"
                required
                value={formSettings.merchantName}
                onChange={(e) =>
                  setFormSettings((s) => ({ ...s, merchantName: e.target.value }))
                }
                className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-[#F7F8FC] dark:bg-white/[0.03] px-4 py-3 text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>

            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.02] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <QrCode className="h-4 w-4 text-[#5D5FEF]" />
                  Custom UPI QR Code Image (Optional)
                </span>
                {formSettings.upiQrImage && (
                  <button
                    type="button"
                    onClick={() =>
                      setFormSettings((s) => ({ ...s, upiQrImage: '' }))
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Reset to Auto QR
                  </button>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                {formSettings.upiQrImage ? (
                  <img
                    src={formSettings.upiQrImage}
                    alt="Custom UPI QR"
                    onClick={() => setLightboxSrc(formSettings.upiQrImage!)}
                    className="h-24 w-24 rounded-xl bg-white p-1 object-contain border border-black/10 cursor-pointer shrink-0"
                  />
                ) : (
                  <div className="h-24 w-24 rounded-xl border border-dashed border-black/15 dark:border-white/15 flex items-center justify-center text-slate-400 shrink-0">
                    <QrCode className="h-8 w-8 text-[#5D5FEF]/70" />
                  </div>
                )}

                <div className="flex-1 space-y-2 text-xs">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formSettings.upiQrImage
                      ? 'Custom QR uploaded! Buyers will scan this image when paying via UPI.'
                      : 'Currently using auto-generated dynamic QR from your UPI ID. Upload your PhonePe / GPay / Paytm QR image if you prefer.'}
                  </p>
                  <label className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D5FEF]/15 hover:bg-[#5D5FEF]/25 px-3 py-2 text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF] cursor-pointer transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    {formSettings.upiQrImage ? 'Change UPI QR Image' : 'Upload UPI QR Image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleQrUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Tiered USDT UPI Rates (INR) &amp; Card (-1%)
                </label>
                <span className="text-[11px] font-medium text-emerald-500">
                  Card auto = UPI − 1%
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {[...USDT_TIER_BANDS].reverse().map((band) => {
                  const tiers = {
                    ...DEFAULT_USDT_TIERS,
                    ...(formSettings.usdtTiers || {}),
                  };
                  const upiVal = tiers[band.key];
                  const cardVal = (upiVal * 0.99).toFixed(2);
                  return (
                    <div
                      key={band.key}
                      className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.02] p-3"
                    >
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                        {band.label}
                      </label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={upiVal}
                        onChange={(e) => {
                          const nextVal =
                            parseFloat(e.target.value) || DEFAULT_USDT_TIERS[band.key];
                          setFormSettings((s) => ({
                            ...s,
                            rateBelow2L:
                              band.key === 'tier1kTo10k' ? nextVal : s.rateBelow2L,
                            rateAbove2L:
                              band.key === 'tierAbove200k' ? nextVal : s.rateAbove2L,
                            usdtTiers: {
                              ...DEFAULT_USDT_TIERS,
                              ...(s.usdtTiers || {}),
                              [band.key]: nextVal,
                            },
                          }));
                        }}
                        className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 font-mono-num text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                      />
                      <div className="mt-1.5 text-[10px] font-mono-num text-slate-500 dark:text-slate-400">
                        Card (-1%): <span className="font-semibold text-slate-700 dark:text-slate-200">₹{cardVal}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                TRC-20 (TRON / USDT) Deposit Address (Sell / Swap)
              </label>
              <input
                type="text"
                required
                value={
                  formSettings.trc20DepositAddress ??
                  'TKMPRXVwLLESwAm1z4BSzha1V98AkzkNoK'
                }
                onChange={(e) =>
                  setFormSettings((s) => ({
                    ...s,
                    trc20DepositAddress: e.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-[#F7F8FC] dark:bg-white/[0.03] px-4 py-3 font-mono-num text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                BNB Smart Chain (BEP-20 / EVM) Deposit Address
              </label>
              <input
                type="text"
                required
                value={
                  formSettings.evmDepositAddress ??
                  '0x4AcAde2d2ceEa36eE0F4588DF15F2C9da316A258'
                }
                onChange={(e) =>
                  setFormSettings((s) => ({
                    ...s,
                    evmDepositAddress: e.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-[#F7F8FC] dark:bg-white/[0.03] px-4 py-3 font-mono-num text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Bitcoin (BTC) Deposit Address (Sell / Swap)
              </label>
              <input
                type="text"
                required
                value={
                  formSettings.btcDepositAddress ??
                  'bc1qvdfe2dzvrkxeyxy8cjgrt9wlt47tzlwglcxr08'
                }
                onChange={(e) =>
                  setFormSettings((s) => ({
                    ...s,
                    btcDepositAddress: e.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-[#F7F8FC] dark:bg-white/[0.03] px-4 py-3 font-mono-num text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
            </div>

            <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.02] p-4 space-y-3">
              <div className="text-xs font-bold text-[#04020D] dark:text-white">
                Card, Apple Pay, Google Pay, SEPA &amp; Bank Wire Settlement Details
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Card / Apple Pay / Google Pay Checkout Link (Optional URL)
                </label>
                <input
                  type="url"
                  value={formSettings.cardPaymentLink ?? ''}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      cardPaymentLink: e.target.value,
                    }))
                  }
                  placeholder="https://pay.example.com/checkout (optional)"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Bank Name (Wire / Local)
                  </label>
                  <input
                    type="text"
                    value={formSettings.bankName ?? ''}
                    onChange={(e) =>
                      setFormSettings((s) => ({ ...s, bankName: e.target.value }))
                    }
                    placeholder="Partner Escrow Settlement Bank"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Account Holder Name
                  </label>
                  <input
                    type="text"
                    value={formSettings.bankAccountName ?? ''}
                    onChange={(e) =>
                      setFormSettings((s) => ({
                        ...s,
                        bankAccountName: e.target.value,
                      }))
                    }
                    placeholder="SwitchCrypto P2P Desk"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Bank Account Number
                  </label>
                  <input
                    type="text"
                    value={formSettings.bankAccountNumber ?? ''}
                    onChange={(e) =>
                      setFormSettings((s) => ({
                        ...s,
                        bankAccountNumber: e.target.value,
                      }))
                    }
                    placeholder="50200084192045"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 font-mono-num text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    IFSC / SWIFT Code
                  </label>
                  <input
                    type="text"
                    value={formSettings.bankIfscOrBic ?? ''}
                    onChange={(e) =>
                      setFormSettings((s) => ({
                        ...s,
                        bankIfscOrBic: e.target.value,
                      }))
                    }
                    placeholder="HDFC0000240"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 font-mono-num text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    SEPA IBAN
                  </label>
                  <input
                    type="text"
                    value={formSettings.sepaIban ?? ''}
                    onChange={(e) =>
                      setFormSettings((s) => ({ ...s, sepaIban: e.target.value }))
                    }
                    placeholder="DE89 3704 0044 0532 0130 00"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 font-mono-num text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    SEPA BIC / SWIFT
                  </label>
                  <input
                    type="text"
                    value={formSettings.sepaBic ?? ''}
                    onChange={(e) =>
                      setFormSettings((s) => ({ ...s, sepaBic: e.target.value }))
                    }
                    placeholder="COBADEFFXXX"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 font-mono-num text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BellRing className="h-4 w-4 text-sky-500" />
                  <span className="text-xs font-bold text-[#04020D] dark:text-white">
                    Instant Telegram Order Notifications
                  </span>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formSettings.telegramEnabled)}
                    onChange={(e) =>
                      setFormSettings((s) => ({
                        ...s,
                        telegramEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#5D5FEF] rounded cursor-pointer"
                  />
                  Enable Alerts
                </label>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Get instant Telegram alerts on New Order, Payment Proof Upload, Appeal, or Cancellation. Use a <strong>24/7 Google Apps Script Webhook URL</strong> (keeps your Bot Token 100% private &amp; works even when Admin Panel is closed), or enter Bot Token + Chat ID for active Admin monitoring.
              </p>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    24/7 Webhook URL (Recommended — Google Apps Script / Cloudflare Worker)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
                      setCopiedScript(true);
                      setTimeout(() => setCopiedScript(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2.5 py-1 text-[10px] font-bold text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedScript ? 'Script Copied!' : 'Copy Google Apps Script Code'}
                  </button>
                </div>
                <input
                  type="url"
                  value={formSettings.telegramWebhookUrl ?? ''}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      telegramWebhookUrl: e.target.value,
                    }))
                  }
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-sky-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-sky-500/15">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Private Admin Bot Token (Admin-Only Fallback)
                  </label>
                  <input
                    type="password"
                    value={botTokenInput}
                    onChange={(e) => setBotTokenInput(e.target.value)}
                    placeholder="123456789:ABCdef... (from @BotFather)"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 font-mono-num text-xs text-[#04020D] dark:text-white outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    Telegram Channel / Chat ID (-100... or @channelusername)
                  </label>
                  <input
                    type="text"
                    value={chatIdInput}
                    onChange={(e) => setChatIdInput(e.target.value)}
                    placeholder="e.g. @switchcrypto_alerts or -1001234567890"
                    className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 font-mono-num text-xs text-[#04020D] dark:text-white outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={tgTesting}
                  onClick={handleTestTelegram}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  {tgTesting ? 'Sending Test...' : 'Send Test Telegram Message'}
                </button>
                {tgTestStatus && (
                  <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                    {tgTestStatus}
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-violet-500" />
                  <span className="text-xs font-bold text-[#04020D] dark:text-white">
                    Free AI Auto-Responder (Help, Seller &amp; Escrow Desk)
                  </span>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formSettings.aiAutoReplyEnabled !== false}
                    onChange={(e) =>
                      setFormSettings((s) => ({
                        ...s,
                        aiAutoReplyEnabled: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-[#5D5FEF] rounded cursor-pointer"
                  />
                  Enable AI Auto-Reply
                </label>
              </div>

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Built-in smart AI handles Hindi, Hinglish &amp; English questions automatically across <strong>Help Desk</strong>, <strong>Seller Desk</strong>, and <strong>Escrow Desk</strong> (0% API cost). Optionally add a free <strong>Google Gemini Apps Script Webhook URL</strong> below for full generative AI replies. Crypto release remains strictly under your manual control.
              </p>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Optional Free Gemini AI Webhook URL (aistudio.google.com + script.google.com)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(AI_APPS_SCRIPT_TEMPLATE);
                      setCopiedAiScript(true);
                      setTimeout(() => setCopiedAiScript(false), 2000);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg bg-violet-500/15 px-2.5 py-1 text-[10px] font-bold text-violet-600 dark:text-violet-300 hover:bg-violet-500/25 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" />
                    {copiedAiScript ? 'Gemini Script Copied!' : 'Copy Free Gemini AI Script'}
                  </button>
                </div>
                <input
                  type="url"
                  value={formSettings.aiWebhookUrl ?? ''}
                  onChange={(e) =>
                    setFormSettings((s) => ({
                      ...s,
                      aiWebhookUrl: e.target.value,
                    }))
                  }
                  placeholder="https://script.google.com/macros/s/.../exec (leave empty to use built-in smart AI)"
                  className="w-full rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-violet-500"
                />
              </div>

              <div className="space-y-2 pt-1 border-t border-violet-500/15">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={aiTestInput}
                    onChange={(e) => setAiTestInput(e.target.value)}
                    placeholder="Test a customer question..."
                    className="flex-1 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-violet-500"
                  />
                  <button
                    type="button"
                    disabled={aiTesting || !aiTestInput.trim()}
                    onClick={async () => {
                      setAiTesting(true);
                      setAiTestReply('');
                      try {
                        const r = await generateAiDeskReply({
                          role: 'help',
                          message: aiTestInput,
                          settings: formSettings,
                        });
                        setAiTestReply(r);
                      } finally {
                        setAiTesting(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {aiTesting ? 'Testing AI...' : 'Test AI Reply'}
                  </button>
                </div>
                {aiTestReply && (
                  <div className="rounded-xl border border-violet-500/25 bg-white dark:bg-[#131220] p-2.5 text-[11px] text-[#04020D] dark:text-slate-100">
                    <strong>AI Preview:</strong> {aiTestReply}
                  </div>
                )}
              </div>
            </div>

            {saveError && (
              <p className="text-xs font-semibold text-rose-500">{saveError}</p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5D5FEF] hover:bg-[#6E70FF] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#5D5FEF]/30 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              Save UPI, Wallets & Pricing
            </button>

            {savedBanner && (
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-500">
                <CheckCircle2 className="h-4 w-4" /> Live exchange settings updated!
              </div>
            )}
          </form>
        ) : tab === 'support' ? (
          /* Help Chatbot Support Tickets Tab */
          <div className="mt-5 space-y-4">
            {supportTickets.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-black/15 dark:border-white/15 py-16 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-[#5D5FEF] mb-2" />
                <div className="text-sm font-bold text-[#04020D] dark:text-white">
                  No Help Chatbot messages yet
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  When a visitor uses the floating &quot;Help&quot; chatbot on your site, their conversation will appear here and forward to your Telegram Channel.
                </p>
              </div>
            ) : (
              <div className="grid lg:grid-cols-12 gap-5">
                <div className="lg:col-span-4 max-h-[540px] overflow-y-auto space-y-2.5 pr-1">
                  {supportTickets.map((t) => {
                    const active = selectedTicket?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedTicketId(t.id)}
                        className={`w-full text-left rounded-2xl border p-3.5 transition-all cursor-pointer ${
                          active
                            ? 'border-[#5D5FEF] bg-[#5D5FEF]/10'
                            : 'border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.02] hover:border-[#5D5FEF]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-mono-num text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                            {t.id}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              t.status === 'resolved'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : 'bg-amber-500/15 text-amber-500'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-[#04020D] dark:text-white truncate">
                          {t.userName} {t.userEmail ? `(${t.userEmail})` : ''}
                        </div>
                        <p className="mt-1 text-[11px] text-slate-500 truncate">
                          {t.lastMessage}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {selectedTicket && (
                  <div className="lg:col-span-8 rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.02] p-4 flex flex-col max-h-[540px]">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-black/8 dark:border-white/10">
                      <div>
                        <div className="font-mono-num text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                          {selectedTicket.id} • {selectedTicket.userName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {selectedTicket.userEmail || 'Guest Visitor'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={supportBusy}
                          onClick={async () => {
                            setSupportBusy(true);
                            try {
                              await onReplySupport(
                                selectedTicket.id,
                                '',
                                selectedTicket.status === 'resolved' ? 'open' : 'resolved'
                              );
                            } finally {
                              setSupportBusy(false);
                            }
                          }}
                          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 cursor-pointer"
                        >
                          {selectedTicket.status === 'resolved'
                            ? 'Reopen Ticket'
                            : 'Mark Resolved'}
                        </button>
                        <button
                          type="button"
                          disabled={supportBusy}
                          onClick={() => onDeleteSupport(selectedTicket.id)}
                          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-500 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto py-3 space-y-2.5 min-h-[260px]">
                      {(selectedTicket.messages || []).map((m) => (
                        <div
                          key={m.id}
                          className={`flex flex-col ${
                            m.sender === 'admin' ? 'items-end' : 'items-start'
                          }`}
                        >
                          <span className="text-[10px] font-semibold text-slate-400 mb-0.5">
                            {m.sender === 'admin'
                              ? 'Admin Support'
                              : m.sender === 'bot'
                              ? 'Help Bot'
                              : selectedTicket.userName}{' '}
                            • {m.time}
                          </span>
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs ${
                              m.sender === 'admin'
                                ? 'bg-[#5D5FEF] text-white'
                                : 'bg-white dark:bg-[#161524] text-[#04020D] dark:text-slate-100 border border-black/8 dark:border-white/10'
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      ))}
                    </div>

                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!supportReplyInput.trim() || supportBusy) return;
                        setSupportBusy(true);
                        try {
                          await onReplySupport(selectedTicket.id, supportReplyInput);
                          setSupportReplyInput('');
                        } finally {
                          setSupportBusy(false);
                        }
                      }}
                      className="flex gap-2 pt-3 border-t border-black/8 dark:border-white/10"
                    >
                      <input
                        type="text"
                        value={supportReplyInput}
                        onChange={(e) => setSupportReplyInput(e.target.value)}
                        placeholder="Type reply to customer Help Chatbot..."
                        className="flex-1 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-[#131220] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                      />
                      <button
                        type="submit"
                        disabled={!supportReplyInput.trim() || supportBusy}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] disabled:opacity-45 px-4 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Reply
                      </button>
                    </form>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Orders Tab */
          <div className="mt-5 space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-black/15 dark:border-white/15 py-16 text-center">
                <Clock className="mx-auto h-8 w-8 text-[#5D5FEF] mb-2" />
                <div className="text-sm font-bold text-[#04020D] dark:text-white">
                  No orders received yet
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  When a buyer creates an order and uploads a payment slip, it will sync here live in real time.
                </p>
              </div>
            ) : selectedOrder ? (
              /* Dedicated Single-Order Screen */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(null)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#131220] hover:bg-black/5 dark:hover:bg-white/10 px-3.5 py-2 text-xs font-bold text-[#04020D] dark:text-white transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Orders
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                      {selectedOrder.id} ({selectedOrder.mode.toUpperCase()})
                    </span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full ${
                        selectedOrder.status === 'completed'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : selectedOrder.status === 'verifying'
                          ? 'bg-[#5D5FEF]/20 text-[#5D5FEF] dark:text-[#C5B5FF]'
                          : selectedOrder.status === 'appealed'
                          ? 'bg-orange-500/20 text-orange-500'
                          : selectedOrder.status === 'cancelled'
                          ? 'bg-slate-500/15 text-slate-400'
                          : selectedOrder.status === 'rejected'
                          ? 'bg-rose-500/15 text-rose-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {selectedOrder.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <div className="grid md:grid-cols-12 gap-5">
                    <div className="md:col-span-6 space-y-3.5">
                      <div className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-xs font-bold text-[#04020D] dark:text-white">
                            {selectedOrder.id} ({selectedOrder.mode.toUpperCase()})
                          </span>
                          <span className="text-xs font-bold text-emerald-500">
                            Send: {selectedOrder.toAmount} {selectedOrder.toCurrency}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 rounded-xl bg-[#5D5FEF]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#5D5FEF] dark:text-[#C5B5FF]">
                          <Mail className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            Customer:{' '}
                            {selectedOrder.buyerEmail ||
                              (selectedOrder.buyerUid
                                ? `UID ${selectedOrder.buyerUid}`
                                : 'Unknown')}
                          </span>
                        </div>

                        <div className="text-xs text-slate-500">
                          Buyer Paid:{' '}
                          <strong className="text-[#04020D] dark:text-white">
                            {selectedOrder.fromAmount} {selectedOrder.fromCurrency}
                          </strong>{' '}
                          via {selectedOrder.paymentMethod}
                        </div>

                        <div className="pt-2 border-t border-black/5 dark:border-white/5">
                          <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                            <span>Buyer Wallet ({selectedOrder.network})</span>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyWallet(selectedOrder.walletAddress)
                              }
                              className="inline-flex items-center gap-1 font-bold text-[#5D5FEF] dark:text-[#C5B5FF] cursor-pointer"
                            >
                              {copiedWallet ? (
                                <>
                                  <Check className="h-3 w-3" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" /> Copy Wallet
                                </>
                              )}
                            </button>
                          </div>
                          <div className="break-all rounded-xl bg-white dark:bg-black/30 p-2.5 font-mono-num text-xs font-semibold text-[#04020D] dark:text-white border border-black/8 dark:border-white/10">
                            {selectedOrder.walletAddress}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 space-y-2.5">
                        <div className="flex items-center justify-between text-xs font-bold text-[#04020D] dark:text-white">
                          <span>Uploaded Payment Slip</span>
                          {selectedOrder.utrNumber && (
                            <span className="font-mono-num text-[11px] text-emerald-500">
                              UTR: {selectedOrder.utrNumber}
                            </span>
                          )}
                        </div>
                        {selectedOrder.proofImage ? (
                          <img
                            src={selectedOrder.proofImage}
                            alt="Buyer Payment Slip"
                            onClick={() => setLightboxSrc(selectedOrder.proofImage!)}
                            className="max-h-44 w-full rounded-xl object-contain bg-black/5 dark:bg-black/30 cursor-pointer border border-black/10 dark:border-white/10"
                          />
                        ) : (
                          <div className="rounded-xl bg-black/5 dark:bg-white/[0.03] py-6 text-center text-xs text-slate-400">
                            Buyer has not uploaded a payment slip yet.
                          </div>
                        )}
                      </div>

                      <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 space-y-3">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-semibold text-slate-500">
                              Payout TxHash (after sending crypto)
                            </label>
                            <button
                              type="button"
                              onClick={handleGenerateTxHash}
                              className="text-[11px] font-semibold text-[#5D5FEF] dark:text-[#C5B5FF] hover:underline cursor-pointer"
                            >
                              Generate Demo Hash
                            </button>
                          </div>
                          <input
                            type="text"
                            value={txHashInput}
                            onChange={(e) => setTxHashInput(e.target.value)}
                            placeholder="Paste blockchain TxHash..."
                            className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] px-3 py-2 font-mono-num text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={handleApproveOrder}
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 py-2.5 text-xs font-bold text-white shadow-md cursor-pointer"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Verify Payment & Mark Successful
                        </button>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={rejectNote}
                            onChange={(e) => setRejectNote(e.target.value)}
                            placeholder="Rejection reason (optional)..."
                            className="flex-1 rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleRejectOrder}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/20 cursor-pointer"
                          >
                            <AlertCircle className="h-3.5 w-3.5" />
                            Reject
                          </button>
                        </div>
                      </div>

                      {/* Admin-Controlled Escrow & Separate Escrow Desk Messaging */}
                      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-300">
                            <ShieldCheck className="h-4 w-4" />
                            Admin Escrow Control
                          </span>
                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-600 dark:text-amber-300">
                            {(selectedOrder.escrowStatus || 'not_locked').replace('_', ' ')}
                          </span>
                        </div>

                        {selectedOrder.status === 'appealed' && (
                          <div className="rounded-xl border border-orange-500/35 bg-orange-500/10 p-2.5 text-[11px] text-orange-700 dark:text-orange-200">
                            <strong>Buyer Appeal Filed:</strong>{' '}
                            {selectedOrder.appealReason || 'Escrow assistance requested after 30m timer.'}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          {(
                            [
                              { status: 'escrow_held', label: 'Hold in Escrow' },
                              { status: 'dispute_review', label: 'Dispute Review' },
                              { status: 'escrow_released', label: 'Release Escrow' },
                              { status: 'escrow_refunded', label: 'Refund / Close' },
                            ] as const
                          ).map((btn) => {
                            const isCurrent = selectedOrder.escrowStatus === btn.status;
                            return (
                              <button
                                key={btn.status}
                                type="button"
                                disabled={escrowBusy}
                                onClick={async () => {
                                  setEscrowBusy(true);
                                  try {
                                    await onUpdateEscrow(
                                      selectedOrder.id,
                                      btn.status,
                                      escrowMessageInput.trim() || undefined
                                    );
                                    if (escrowMessageInput.trim()) {
                                      setEscrowMessageInput('');
                                    }
                                  } finally {
                                    setEscrowBusy(false);
                                  }
                                }}
                                className={`rounded-xl px-2.5 py-2 text-[11px] font-bold transition-colors cursor-pointer ${
                                  isCurrent
                                    ? 'bg-amber-500 text-white'
                                    : 'border border-amber-500/30 bg-white dark:bg-[#131220] text-amber-700 dark:text-amber-200 hover:bg-amber-500/15'
                                }`}
                              >
                                {btn.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="space-y-2 pt-1 border-t border-amber-500/20">
                          <label className="block text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                            Separate Escrow Desk Message (Sent separately from Seller Chat)
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={escrowMessageInput}
                              onChange={(e) => setEscrowMessageInput(e.target.value)}
                              placeholder="Official Escrow Desk instruction..."
                              className="flex-1 rounded-xl border border-amber-500/30 bg-white dark:bg-[#11101D] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-amber-500"
                            />
                            <button
                              type="button"
                              disabled={!escrowMessageInput.trim() || escrowBusy}
                              onClick={async () => {
                                if (!escrowMessageInput.trim()) return;
                                setEscrowBusy(true);
                                try {
                                  await onUpdateEscrow(
                                    selectedOrder.id,
                                    selectedOrder.escrowStatus || 'escrow_held',
                                    escrowMessageInput.trim()
                                  );
                                  setEscrowMessageInput('');
                                } finally {
                                  setEscrowBusy(false);
                                }
                              }}
                              className="shrink-0 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-45 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                            >
                              Send Escrow Msg
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Admin Delete Transaction Control */}
                      <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-3.5">
                        {confirmDeleteId !== selectedOrder.id ? (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(selectedOrder.id)}
                            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-white dark:bg-[#131220] hover:bg-rose-500/10 py-2 text-xs font-bold text-rose-500 transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete This Transaction
                          </button>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-[11px] font-bold text-rose-500 text-center">
                              Delete {selectedOrder.id} permanently?
                            </p>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={deleting}
                                onClick={async () => {
                                  setDeleting(true);
                                  try {
                                    await onDeleteOrder(selectedOrder.id);
                                    setConfirmDeleteId(null);
                                    setSelectedOrderId(null);
                                  } finally {
                                    setDeleting(false);
                                  }
                                }}
                                className="flex-1 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 py-2 text-xs font-bold text-white cursor-pointer"
                              >
                                {deleting ? 'Deleting...' : 'Yes, Delete'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="flex-1 rounded-xl border border-black/15 dark:border-white/15 bg-white dark:bg-white/5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="md:col-span-6">
                      <OrderChatBox
                        messages={selectedOrder.messages || []}
                        currentRole="admin"
                        onSendMessage={(text, img) =>
                          onSendChat(selectedOrder.id, 'admin', text, img)
                        }
                        onPreviewImage={setLightboxSrc}
                      />
                    </div>
                </div>
              </div>
            ) : (
              /* Full-width Orders List / By Customer History (Click any order to open dedicated view) */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {viewMode === 'orders' &&
                      (
                        [
                          { key: 'all', label: `All (${orders.length})` },
                          { key: 'verifying', label: `Needs Review (${verifyingCount})` },
                          { key: 'appealed', label: `Appeals (${appealedCount})` },
                          { key: 'awaiting_payment', label: 'Awaiting Payment' },
                          { key: 'completed', label: `Completed (${completedCount})` },
                          { key: 'cancelled', label: 'Cancelled' },
                          { key: 'rejected', label: 'Rejected' },
                        ] as const
                      ).map((item) => (
                        <button
                          key={item.key}
                          onClick={() => setFilter(item.key)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                            filter === item.key
                              ? 'bg-[#5D5FEF] text-white'
                              : 'border border-black/10 dark:border-white/10 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                  </div>

                  <div className="inline-flex rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.04] p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('orders')}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                        viewMode === 'orders'
                          ? 'bg-[#5D5FEF] text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      All Orders ({orders.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('customers')}
                      className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer transition-colors ${
                        viewMode === 'customers'
                          ? 'bg-[#5D5FEF] text-white'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Users className="h-3.5 w-3.5" />
                      By Customer ({customerGroups.length})
                    </button>
                  </div>
                </div>

                {viewMode === 'customers' ? (
                  <div className="grid sm:grid-cols-2 gap-3.5 max-h-[580px] overflow-y-auto pr-1">
                    {customerGroups.map((group) => {
                      const isExpanded =
                        (selectedCustomerKey ?? customerGroups[0]?.key) === group.key;
                      return (
                        <div
                          key={group.key}
                          className={`rounded-2xl border transition-all ${
                            isExpanded
                              ? 'border-[#5D5FEF]/60 bg-[#5D5FEF]/5'
                              : 'border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.02]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedCustomerKey((prev) =>
                                prev === group.key ? null : group.key
                              )
                            }
                            className="w-full p-3.5 text-left cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#04020D] dark:text-white truncate">
                                <Mail className="h-3.5 w-3.5 shrink-0 text-[#5D5FEF]" />
                                <span className="truncate">{group.label}</span>
                              </span>
                              <span className="shrink-0 rounded-full bg-[#5D5FEF] px-2 py-0.5 text-[10px] font-bold text-white">
                                {group.orders.length}{' '}
                                {group.orders.length === 1 ? 'order' : 'orders'}
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                              <span>
                                {group.pendingCount > 0
                                  ? `${group.pendingCount} active`
                                  : `${group.completedCount} completed`}
                              </span>
                              <span>Latest: {group.orders[0]?.createdAt}</span>
                            </div>
                          </button>

                          {isExpanded && (
                            <div className="border-t border-black/8 dark:border-white/8 px-2.5 py-2 space-y-1.5">
                              {group.orders.map((ord) => (
                                <button
                                  key={ord.id}
                                  type="button"
                                  onClick={() => setSelectedOrderId(ord.id)}
                                  className="w-full text-left rounded-xl border border-black/8 dark:border-white/8 bg-white dark:bg-[#131220] hover:border-[#5D5FEF] px-3 py-2 text-xs transition-colors cursor-pointer"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="font-mono-num font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                                      {ord.id}
                                    </span>
                                    <span className="text-[10px] font-bold uppercase text-slate-500">
                                      {ord.status.replace('_', ' ')}
                                    </span>
                                  </div>
                                  <div className="mt-0.5 flex items-center justify-between font-mono-num font-semibold text-[#04020D] dark:text-white">
                                    <span>
                                      {ord.fromAmount} {ord.fromCurrency} → {ord.toAmount}{' '}
                                      {ord.toCurrency}
                                    </span>
                                    <span className="text-[10px] text-slate-400">
                                      {ord.createdAt}
                                    </span>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 py-12 text-center text-xs text-slate-500">
                    No orders match the "{filter.replace('_', ' ')}" filter.
                  </div>
                ) : (
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[580px] overflow-y-auto pr-1">
                    {filteredOrders.map((ord) => (
                      <button
                        key={ord.id}
                        type="button"
                        onClick={() => setSelectedOrderId(ord.id)}
                        className="w-full text-left rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.02] hover:border-[#5D5FEF] hover:bg-[#5D5FEF]/5 p-4 transition-all cursor-pointer"
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-mono-num text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                            {ord.id}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              ord.status === 'completed'
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : ord.status === 'verifying'
                                ? 'bg-[#5D5FEF]/20 text-[#5D5FEF] dark:text-[#C5B5FF]'
                                : ord.status === 'appealed'
                                ? 'bg-orange-500/20 text-orange-500'
                                : ord.status === 'cancelled'
                                ? 'bg-slate-500/15 text-slate-400'
                                : ord.status === 'rejected'
                                ? 'bg-rose-500/15 text-rose-500'
                                : 'bg-amber-500/15 text-amber-500'
                            }`}
                          >
                            {ord.status.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="font-mono-num text-sm font-bold text-[#04020D] dark:text-white">
                          {ord.fromAmount} {ord.fromCurrency} → {ord.toAmount}{' '}
                          {ord.toCurrency}
                        </div>
                        <div className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#5D5FEF] dark:text-[#C5B5FF] truncate">
                          <Mail className="h-3 w-3 shrink-0" />
                          <span className="truncate">
                            {ord.buyerEmail ||
                              (ord.buyerUid
                                ? `UID: ${ord.buyerUid.slice(0, 10)}`
                                : 'Guest Buyer')}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                          <span>{ord.paymentMethod}</span>
                          <span>{ord.createdAt}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {lightboxSrc && (
        <div
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 cursor-pointer"
        >
          <img
            src={lightboxSrc}
            alt="Full Slip"
            className="max-h-[88vh] max-w-full rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
