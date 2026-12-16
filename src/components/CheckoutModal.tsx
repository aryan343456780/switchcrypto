import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Gavel,
  Loader2,
  Lock,
  MessageSquare,
  QrCode,
  ShieldCheck,
  Smartphone,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import type {
  EscrowStatus,
  OrderRecord,
  P2PSettings,
  PaymentMethod,
} from '../data/currencies';

function resolveOrderPaymentId(order: OrderRecord): PaymentMethod['id'] {
  if (order.paymentMethodId && order.paymentMethodId !== 'swap') {
    return order.paymentMethodId;
  }
  const name = (order.paymentMethod || '').toLowerCase();
  if (name.includes('upi')) return 'upi';
  if (name.includes('apple')) return 'apple_pay';
  if (name.includes('google')) return 'google_pay';
  if (name.includes('sepa')) return 'sepa';
  if (name.includes('bank') || name.includes('wire')) return 'bank_wire';
  return 'card';
}
import { compressImageFile } from '../utils/imageUtils';
import type { CheckoutDraft } from './ExchangeWidget';
import { OrderChatBox } from './OrderChatBox';

const VERIFY_WINDOW_MS = 30 * 60 * 1000;

const ESCROW_BADGE_INFO: Record<
  EscrowStatus,
  { label: string; desc: string; tone: string }
> = {
  not_locked: {
    label: 'Awaiting Escrow Lock',
    desc: 'SwitchCrypto Escrow protection is ready to secure this transaction.',
    tone: 'border-slate-400/25 bg-slate-500/10 text-slate-600 dark:text-slate-300',
  },
  escrow_held: {
    label: 'Funds Secured in Escrow',
    desc: 'Crypto is locked in SwitchCrypto Escrow pending payment settlement.',
    tone: 'border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300',
  },
  dispute_review: {
    label: 'Escrow Dispute Review',
    desc: 'An Escrow Resolution Officer is reviewing this appeal and payment proof.',
    tone: 'border-orange-500/35 bg-orange-500/10 text-orange-600 dark:text-orange-300',
  },
  escrow_released: {
    label: 'Escrow Released',
    desc: 'Crypto has been released from Escrow to your wallet.',
    tone: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  },
  escrow_refunded: {
    label: 'Escrow Refunded / Closed',
    desc: 'Order closed or refunded under SwitchCrypto Escrow Protection.',
    tone: 'border-rose-500/35 bg-rose-500/10 text-rose-600 dark:text-rose-300',
  },
  cancelled: {
    label: 'Order Cancelled',
    desc: 'Transaction was cancelled before settlement.',
    tone: 'border-slate-400/25 bg-slate-500/10 text-slate-500 dark:text-slate-400',
  },
};

interface CheckoutModalProps {
  draft: CheckoutDraft | null;
  activeOrder: OrderRecord | null;
  settings: P2PSettings;
  onClose: () => void;
  onCreateOrder: (order: OrderRecord) => Promise<OrderRecord>;
  onUploadProof: (orderId: string, proofImage: string, utrNumber: string) => Promise<void>;
  onCancelOrder: (orderId: string, reason?: string) => Promise<void>;
  onFileAppeal: (orderId: string, reason: string) => Promise<void>;
  onSendChat: (
    orderId: string,
    sender: 'user' | 'admin' | 'escrow',
    text: string,
    image?: string
  ) => Promise<void>;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  draft,
  activeOrder,
  settings,
  onClose,
  onCreateOrder,
  onUploadProof,
  onCancelOrder,
  onFileAppeal,
  onSendChat,
}) => {
  const [walletAddress, setWalletAddress] = useState('');
  const [ibanOrCard, setIbanOrCard] = useState('DE89 3704 0044 0532 0130 00');
  const [upiId, setUpiId] = useState('rahul.sharma@okicici');
  const [utrNumber, setUtrNumber] = useState('');
  const [proofPreview, setProofPreview] = useState<string>('');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [appealReasonInput, setAppealReasonInput] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const isOpen = Boolean(draft || activeOrder);

  // Reset wallet form only when opening a fresh draft without an activeOrder
  useEffect(() => {
    if (draft && !activeOrder) {
      setWalletAddress('');
      setUtrNumber('');
      setProofPreview('');
      setSubmitError('');
    }
  }, [draft, activeOrder]);

  const trc20Address =
    settings.trc20DepositAddress || 'TKMPRXVwLLESwAm1z4BSzha1V98AkzkNoK';
  const evmAddress =
    settings.evmDepositAddress || '0x4AcAde2d2ceEa36eE0F4588DF15F2C9da316A258';
  const btcAddress =
    settings.btcDepositAddress || 'bc1qvdfe2dzvrkxeyxy8cjgrt9wlt47tzlwglcxr08';

  const getDepositAddress = (order: OrderRecord) => {
    const cur = order.fromCurrency.toUpperCase();
    if (cur === 'USDT' || cur === 'TRX') return trc20Address;
    if (cur === 'BTC') return btcAddress;
    return evmAddress;
  };

  const buyPaymentId = activeOrder ? resolveOrderPaymentId(activeOrder) : 'card';
  const isUpiBuy = activeOrder?.mode === 'buy' && buyPaymentId === 'upi';

  const hasCustomUploadedQr = Boolean(
    settings.upiQrImage && settings.upiQrImage !== '/upi-qr.jpg'
  );

  const upiPayUri =
    isUpiBuy && activeOrder
      ? `upi://pay?pa=${encodeURIComponent(settings.upiId.trim()).replace(
          /%40/g,
          '@'
        )}&pn=${encodeURIComponent(settings.merchantName)}&am=${activeOrder.fromAmount.toFixed(
          2
        )}&cu=${activeOrder.fromCurrency}&tn=${encodeURIComponent(
          `Order ${activeOrder.id}`
        )}`
      : '';

  // Generate scannable QR only for UPI Buy orders or Crypto Deposit Address (Sell / Swap)
  useEffect(() => {
    if (!activeOrder) return;
    if (activeOrder.mode === 'buy' && !isUpiBuy) {
      setQrDataUrl('');
      return;
    }
    const qrPayload =
      activeOrder.mode === 'buy'
        ? upiPayUri
        : getDepositAddress(activeOrder);

    QRCode.toDataURL(qrPayload, { width: 240, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [
    activeOrder?.id,
    activeOrder?.mode,
    isUpiBuy,
    upiPayUri,
    trc20Address,
    evmAddress,
    btcAddress,
  ]);

  // Reset cancel/appeal inputs when activeOrder changes
  useEffect(() => {
    setConfirmCancel(false);
    setCancelReason('');
    setAppealReasonInput('');
    setSubmitError('');
  }, [activeOrder?.id]);

  // Live 1-second 30-minute countdown timer while payment is verifying
  useEffect(() => {
    if (activeOrder?.status !== 'verifying') return;
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [activeOrder?.id, activeOrder?.status, activeOrder?.paidAtMs]);

  if (!isOpen) return null;

  const copyText = (key: string, val: string) => {
    navigator.clipboard?.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  // Phase 1: Create P2P Order (wallet entry)
  if (!activeOrder && draft) {
    const isUpiPayout = draft.paymentMethod?.id === 'upi';
    const destinationLabel =
      draft.mode === 'sell'
        ? isUpiPayout
          ? 'Your UPI ID for Payout (GPay / PhonePe / Paytm)'
          : `Recipient ${
              draft.paymentMethod?.id === 'sepa' ? 'IBAN Account' : 'Bank / Card'
            }`
        : `Your ${draft.toCode} (${draft.network}) Wallet Address`;

    const canCreate =
      draft.mode === 'sell'
        ? isUpiPayout
          ? upiId.includes('@') && upiId.trim().length >= 5
          : ibanOrCard.trim().length >= 8
        : walletAddress.trim().length >= 12;

    const handleCreate = async () => {
      if (!canCreate || submitting) return;
      setSubmitting(true);
      setSubmitError('');
      const id = `SW-${Math.floor(100000 + Math.random() * 899999)}`;
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      try {
        await onCreateOrder({
          id,
          mode: draft.mode,
          fromAmount: draft.fromAmount,
          fromCurrency: draft.fromCode,
          toAmount: draft.toAmount,
          toCurrency: draft.toCode,
          network: draft.network,
          paymentMethod: draft.paymentMethod?.name || 'Crypto Swap',
          paymentMethodId: draft.paymentMethod?.id || 'swap',
          walletAddress:
            draft.mode === 'sell'
              ? isUpiPayout
                ? upiId.trim()
                : ibanOrCard.trim()
              : walletAddress.trim(),
          feeUsd: Number((draft.feeUsd + draft.networkFeeUsd).toFixed(2)),
          rate: draft.unitRate,
          status: 'awaiting_payment',
          txHash: '',
          createdAt: now,
          messages: [
            {
              id: `msg-${Date.now()}`,
              sender: 'system',
              text: `P2P Order ${id} created. Pay ${draft.fromAmount} ${draft.fromCode} & upload your payment slip to receive ${draft.toAmount} ${draft.toCode}.`,
              time: now,
            },
          ],
        });
      } catch (err: any) {
        setSubmitError(err?.message || 'Unable to create order. Please retry.');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-md p-3 pt-4 sm:p-5 overflow-y-auto">
        <div className="my-auto w-full max-w-lg rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#11101D] p-5 sm:p-6 shadow-2xl">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-black/8 dark:border-white/10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                aria-label="Go back"
                className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/12 bg-[#F7F8FC] dark:bg-white/[0.06] hover:bg-black/5 dark:hover:bg-white/12 px-3 py-2 text-xs font-bold text-[#04020D] dark:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#5D5FEF] dark:text-[#C5B5FF]">
                  Step 1 of 2 • P2P Escrow Order
                </span>
                <h3 className="font-display text-lg sm:text-xl font-bold text-[#04020D] dark:text-white">
                  Enter Receiving Details
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close checkout"
              className="rounded-xl p-2 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="my-5 rounded-2xl bg-[#F7F8FC] dark:bg-white/[0.04] border border-black/5 dark:border-white/8 p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">You Pay</div>
              <div className="font-mono-num text-base font-bold text-[#04020D] dark:text-white">
                {draft.fromAmount} {draft.fromCode}
              </div>
            </div>
            <div className="text-xs font-bold text-[#5D5FEF] px-3 py-1 rounded-full bg-[#5D5FEF]/10">
              {draft.paymentMethod?.name || 'Swap'}
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-500 dark:text-slate-400">You Receive</div>
              <div className="font-mono-num text-base font-bold text-emerald-500">
                {draft.toAmount} {draft.toCode}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <Wallet className="h-3.5 w-3.5 text-[#5D5FEF]" />
                  {destinationLabel}
                </label>
              </div>

              {draft.mode === 'sell' ? (
                <input
                  type="text"
                  value={isUpiPayout ? upiId : ibanOrCard}
                  onChange={(e) =>
                    isUpiPayout ? setUpiId(e.target.value) : setIbanOrCard(e.target.value)
                  }
                  placeholder={isUpiPayout ? 'yourname@okicici' : 'IBAN or Bank Account'}
                  className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-white dark:bg-white/[0.03] px-4 py-3 font-mono-num text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                />
              ) : (
                <input
                  type="text"
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder={`Paste your ${draft.toCode} (${draft.network}) wallet address`}
                  className="w-full rounded-2xl border border-black/15 dark:border-white/15 bg-white dark:bg-white/[0.03] px-4 py-3 font-mono-num text-sm text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                />
              )}
            </div>

            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-300">
              Our P2P Escrow Desk verifies your payment slip & transfers{' '}
              <strong>
                {draft.toAmount} {draft.toCode} ({draft.network})
              </strong>{' '}
              directly to this address. Double-check your address before creating the order.
            </div>

            {submitError && (
              <p className="text-xs font-semibold text-rose-500">{submitError}</p>
            )}

            <button
              type="button"
              disabled={!canCreate || submitting}
              onClick={handleCreate}
              className="w-full rounded-2xl bg-[#5D5FEF] hover:bg-[#6E70FF] disabled:opacity-45 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#5D5FEF]/30 transition-all cursor-pointer"
            >
              {submitting ? 'Creating Order...' : 'Create Order & Go to Payment'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Phase 2: Live Binance P2P Style Order Room (Pay + Upload Proof + Chat + Admin Verification)
  if (!activeOrder) return null;

  const isCompleted = activeOrder.status === 'completed';
  const isVerifying = activeOrder.status === 'verifying';
  const isAppealed = activeOrder.status === 'appealed';
  const isCancelled = activeOrder.status === 'cancelled';
  const isRejected = activeOrder.status === 'rejected';
  const isAwaiting = activeOrder.status === 'awaiting_payment';

  const paidAnchorMs = activeOrder.paidAtMs || activeOrder.createdAtMs || nowMs;
  const appealDeadlineMs = paidAnchorMs + VERIFY_WINDOW_MS;
  const remainingMs = Math.max(0, appealDeadlineMs - nowMs);
  const appealUnlocked = remainingMs === 0;
  const timerProgressPct = Math.min(
    100,
    Math.max(0, Math.round(((VERIFY_WINDOW_MS - remainingMs) / VERIFY_WINDOW_MS) * 100))
  );
  const remMins = String(Math.floor(remainingMs / 60000)).padStart(2, '0');
  const remSecs = String(Math.floor((remainingMs % 60000) / 1000)).padStart(2, '0');

  const escrowMeta = activeOrder.escrowStatus
    ? ESCROW_BADGE_INFO[activeOrder.escrowStatus]
    : null;

  const handleCancelTransaction = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await onCancelOrder(activeOrder.id, cancelReason);
      setConfirmCancel(false);
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to cancel order. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAppealSubmit = async () => {
    if (!appealUnlocked || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await onFileAppeal(activeOrder.id, appealReasonInput);
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to submit appeal. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setProofPreview(compressed);
    } catch {
      // ignore
    }
    e.target.value = '';
  };

  const handleSubmitProof = async () => {
    if (!proofPreview || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      await onUploadProof(activeOrder.id, proofPreview, utrNumber.trim());
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to upload proof. Please retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const depositAddress = getDepositAddress(activeOrder);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-md p-3 pt-4 sm:p-5 overflow-y-auto">
      <div className="my-auto w-full max-w-4xl rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#11101D] p-4 sm:p-6 shadow-2xl">
        {/* Header & Live Status Pill */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-black/8 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-xs font-bold text-[#5D5FEF] dark:text-[#C5B5FF]">
                ORDER {activeOrder.id}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                  isCompleted
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : isVerifying
                    ? 'bg-[#5D5FEF]/15 text-[#5D5FEF] dark:text-[#C5B5FF]'
                    : isAppealed
                    ? 'bg-orange-500/15 text-orange-500'
                    : isCancelled
                    ? 'bg-slate-500/15 text-slate-400'
                    : isRejected
                    ? 'bg-rose-500/15 text-rose-500'
                    : 'bg-amber-500/15 text-amber-500'
                }`}
              >
                {isCompleted ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Completed
                  </>
                ) : isVerifying ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" /> Verifying ({remMins}:{remSecs})
                  </>
                ) : isAppealed ? (
                  <>
                    <Gavel className="h-3 w-3" /> Appeal Active
                  </>
                ) : isCancelled ? (
                  <>
                    <Ban className="h-3 w-3" /> Cancelled
                  </>
                ) : isRejected ? (
                  <>
                    <AlertCircle className="h-3 w-3" /> Re-upload Needed
                  </>
                ) : (
                  <>
                    <Clock className="h-3 w-3" /> Awaiting Payment
                  </>
                )}
              </span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#04020D] dark:text-white mt-0.5">
              {activeOrder.fromAmount} {activeOrder.fromCurrency} →{' '}
              <span className="text-emerald-500">
                {activeOrder.toAmount} {activeOrder.toCurrency}
              </span>
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to exchange"
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/12 bg-[#F7F8FC] dark:bg-white/[0.06] hover:bg-black/5 dark:hover:bg-white/12 px-3 py-2 text-xs font-bold text-[#04020D] dark:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close payment room"
              className="rounded-xl p-2 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* 2-Column P2P Room */}
        <div className="mt-5 grid lg:grid-cols-12 gap-5">
          {/* Left: Payment Instructions / Proof Upload / Success */}
          <div className="lg:col-span-7 space-y-4">
            {/* Wallet Target Summary */}
            <div className="rounded-2xl bg-[#F7F8FC] dark:bg-white/[0.03] border border-black/8 dark:border-white/8 p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Receiving Address ({activeOrder.network})</span>
                <button
                  type="button"
                  onClick={() => copyText('wallet', activeOrder.walletAddress)}
                  className="font-semibold text-[#5D5FEF] dark:text-[#C5B5FF] hover:underline cursor-pointer"
                >
                  {copiedKey === 'wallet' ? 'Copied!' : 'Copy'}
                </button>
              </div>
              <div className="truncate font-mono-num font-semibold text-[#04020D] dark:text-white">
                {activeOrder.walletAddress}
              </div>
            </div>

            {/* Admin-Controlled Escrow Protection Banner */}
            {(escrowMeta || activeOrder.escrowNote) && (
              <div
                className={`rounded-2xl border p-3.5 text-xs space-y-1.5 ${
                  escrowMeta?.tone ||
                  'border-amber-500/35 bg-amber-500/10 text-amber-600 dark:text-amber-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-bold">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    Escrow Status: {escrowMeta?.label || 'Escrow Active'}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider opacity-80">
                    Escrow Protected
                  </span>
                </div>
                {escrowMeta?.desc && (
                  <p className="text-[11px] opacity-90">{escrowMeta.desc}</p>
                )}
                {activeOrder.escrowNote && (
                  <div className="mt-1.5 rounded-xl bg-white/75 dark:bg-black/30 px-3 py-2 text-[11px] font-semibold text-[#04020D] dark:text-white border border-black/5 dark:border-white/10">
                    Escrow Desk Message: {activeOrder.escrowNote}
                  </div>
                )}
              </div>
            )}

            {/* Cancelled State */}
            {isCancelled && (
              <div className="rounded-2xl border border-slate-400/25 bg-slate-500/10 p-5 space-y-3">
                <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 font-display text-base font-bold">
                  <Ban className="h-5 w-5 text-slate-500" />
                  Transaction Cancelled
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {activeOrder.cancelReason
                    ? `Reason: ${activeOrder.cancelReason}`
                    : 'This transaction was cancelled by you. No funds were processed.'}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Exchange
                </button>
              </div>
            )}

            {/* Appealed State */}
            {isAppealed && (
              <div className="rounded-2xl border border-orange-500/35 bg-orange-500/10 p-5 space-y-3">
                <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-display text-base font-bold">
                  <Gavel className="h-5 w-5" />
                  Appeal Filed • Under Escrow Review
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Your appeal has been escalated to the Escrow Resolution Desk. An Escrow Officer will review your payment slip and communicate via the official Escrow Desk chat on the right.
                </p>
                {activeOrder.appealReason && (
                  <div className="rounded-xl bg-white/80 dark:bg-black/30 p-3 text-xs text-[#04020D] dark:text-white border border-black/5 dark:border-white/10">
                    <strong>Your Appeal:</strong> {activeOrder.appealReason}
                  </div>
                )}
                {activeOrder.utrNumber && (
                  <div className="font-mono-num text-xs font-semibold text-[#04020D] dark:text-white">
                    Submitted UTR / Ref: {activeOrder.utrNumber}
                  </div>
                )}
              </div>
            )}

            {/* Completed State */}
            {isCompleted && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-display text-base font-bold">
                  <ShieldCheck className="h-5 w-5" />
                  Transaction Successful! Crypto Delivered
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Payment has been verified and{' '}
                  <strong>
                    {activeOrder.toAmount} {activeOrder.toCurrency}
                  </strong>{' '}
                  has been transferred to your wallet address.
                </p>
                {activeOrder.txHash && (
                  <div className="rounded-xl bg-white/80 dark:bg-black/30 p-3 flex items-center justify-between gap-2">
                    <span className="truncate font-mono-num text-xs text-[#04020D] dark:text-white">
                      TxHash: {activeOrder.txHash}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText('tx', activeOrder.txHash)}
                      className="shrink-0 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-300 cursor-pointer"
                    >
                      {copiedKey === 'tx' ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Verifying State + 30-Minute Auto Timer & Appeal */}
            {isVerifying && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-[#5D5FEF]/30 bg-[#5D5FEF]/10 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[#5D5FEF] dark:text-[#C5B5FF] font-display text-base font-bold">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Waiting for Payment Verification
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#5D5FEF] px-3 py-1 font-mono-num text-xs font-bold text-white">
                      <Clock className="h-3.5 w-3.5" />
                      {remMins}:{remSecs}
                    </span>
                  </div>

                  {/* 30-minute auto countdown progress bar */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      <span>30-Minute Auto Verification Window</span>
                      <span className="font-mono-num">
                        {appealUnlocked
                          ? '30:00 elapsed'
                          : `${remMins}:${remSecs} left`}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#5D5FEF] to-emerald-500 transition-all duration-500"
                        style={{ width: `${timerProgressPct}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Your payment proof has been submitted. Once the Escrow Verification Desk confirms receipt, your{' '}
                    <strong>
                      {activeOrder.toAmount} {activeOrder.toCurrency}
                    </strong>{' '}
                    will be released automatically to your wallet.
                  </p>
                  {activeOrder.utrNumber && (
                    <div className="font-mono-num text-xs font-semibold text-[#04020D] dark:text-white">
                      Submitted UTR / Ref: {activeOrder.utrNumber}
                    </div>
                  )}
                  {activeOrder.proofImage && (
                    <img
                      src={activeOrder.proofImage}
                      alt="Uploaded Payment Proof"
                      onClick={() => setLightboxSrc(activeOrder.proofImage!)}
                      className="max-h-40 rounded-xl border border-black/10 dark:border-white/15 cursor-pointer"
                    />
                  )}
                </div>

                {/* Appeal Box (Unlocks automatically after 30 minutes) */}
                <div
                  className={`rounded-2xl border p-4 space-y-3 ${
                    appealUnlocked
                      ? 'border-orange-500/40 bg-orange-500/10'
                      : 'border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.02]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#04020D] dark:text-white">
                      {appealUnlocked ? (
                        <Gavel className="h-4 w-4 text-orange-500" />
                      ) : (
                        <Lock className="h-4 w-4 text-slate-400" />
                      )}
                      {appealUnlocked
                        ? '30-Min Timer Finished — File an Appeal'
                        : 'Escrow Appeal (Unlocks after 30 Minutes)'}
                    </span>
                    {!appealUnlocked && (
                      <span className="font-mono-num text-[11px] font-semibold text-[#5D5FEF] dark:text-[#C5B5FF]">
                        Unlocks in {remMins}:{remSecs}
                      </span>
                    )}
                  </div>

                  {appealUnlocked ? (
                    <div className="space-y-2.5">
                      <p className="text-[11px] text-slate-600 dark:text-slate-300">
                        Haven&apos;t received your crypto within 30 minutes? Submit an Appeal and our Escrow Resolution Desk will step in immediately.
                      </p>
                      <textarea
                        rows={2}
                        value={appealReasonInput}
                        onChange={(e) => setAppealReasonInput(e.target.value)}
                        placeholder="Describe your issue or mention UTR/payment timestamp..."
                        className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#11101D] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-orange-500"
                      />
                      {submitError && (
                        <p className="text-xs font-semibold text-rose-500">{submitError}</p>
                      )}
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleAppealSubmit}
                        className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-orange-600 hover:bg-orange-500 disabled:opacity-50 py-2.5 text-xs font-bold text-white shadow-md cursor-pointer"
                      >
                        <Gavel className="h-3.5 w-3.5" />
                        {submitting ? 'Submitting Appeal...' : 'File Appeal to Escrow Desk'}
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      To protect both parties, the File Appeal button automatically unlocks once the 30-minute countdown timer completes. You can still message Seller Desk in chat anytime.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Awaiting Payment OR Rejected (Allow Payment + Upload Proof) */}
            {(isAwaiting || isRejected) && (
              <div className="space-y-4">
                {isRejected && activeOrder.adminNote && (
                  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
                    <strong>Verification Note:</strong> {activeOrder.adminNote} — Please upload a clear payment slip below.
                  </div>
                )}

                {/* Merchant Payment Instructions (Method-Specific for All 6 Methods) */}
                <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#04020D] dark:text-white flex items-center gap-1.5">
                      {activeOrder.mode !== 'buy' || buyPaymentId === 'upi' ? (
                        <QrCode className="h-4 w-4 text-[#5D5FEF]" />
                      ) : buyPaymentId === 'sepa' || buyPaymentId === 'bank_wire' ? (
                        <Building2 className="h-4 w-4 text-[#5D5FEF]" />
                      ) : buyPaymentId === 'apple_pay' || buyPaymentId === 'google_pay' ? (
                        <Smartphone className="h-4 w-4 text-[#5D5FEF]" />
                      ) : (
                        <CreditCard className="h-4 w-4 text-[#5D5FEF]" />
                      )}
                      {activeOrder.mode === 'buy'
                        ? `Step 1: Pay ${activeOrder.fromAmount} ${activeOrder.fromCurrency}`
                        : `Step 1: Send ${activeOrder.fromAmount} ${activeOrder.fromCurrency}`}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-500">
                      {activeOrder.paymentMethod}
                    </span>
                  </div>

                  {activeOrder.mode === 'buy' && buyPaymentId === 'upi' ? (
                    <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-[#F7F8FC] dark:bg-white/[0.03] p-3 border border-black/5 dark:border-white/8">
                      {(hasCustomUploadedQr ? settings.upiQrImage : qrDataUrl) ? (
                        <img
                          src={
                            (hasCustomUploadedQr
                              ? settings.upiQrImage
                              : qrDataUrl)!
                          }
                          alt="UPI Payment QR"
                          onClick={() =>
                            setLightboxSrc(
                              (hasCustomUploadedQr
                                ? settings.upiQrImage
                                : qrDataUrl)!
                            )
                          }
                          title="Click to zoom QR"
                          className="h-28 w-28 rounded-xl bg-white p-1.5 object-contain shrink-0 cursor-pointer"
                        />
                      ) : (
                        <div className="h-28 w-28 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                          <QrCode className="h-12 w-12 text-[#5D5FEF]" />
                        </div>
                      )}
                      <div className="w-full space-y-2 text-xs">
                        <div>
                          <div className="text-[11px] text-slate-500">Merchant Name</div>
                          <div className="font-bold text-[#04020D] dark:text-white">
                            {settings.merchantName}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500">UPI ID / VPA</div>
                          <div className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-black/30 px-2.5 py-1.5 border border-black/8 dark:border-white/10">
                            <span className="truncate font-mono-num font-semibold text-[#04020D] dark:text-white">
                              {settings.upiId}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyText('upi', settings.upiId)}
                              className="shrink-0 text-[#5D5FEF] dark:text-[#C5B5FF] font-bold cursor-pointer"
                            >
                              {copiedKey === 'upi' ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                            {hasCustomUploadedQr
                              ? `Pay exact ${activeOrder.fromAmount} ${activeOrder.fromCurrency}`
                              : `QR auto-fills ${activeOrder.fromAmount} ${activeOrder.fromCurrency}`}
                          </span>
                          {!hasCustomUploadedQr && upiPayUri && (
                            <a
                              href={upiPayUri}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#5D5FEF] hover:bg-[#6E70FF] px-2.5 py-1 text-[11px] font-bold text-white transition-colors"
                            >
                              Pay via UPI App
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : activeOrder.mode === 'buy' &&
                    (buyPaymentId === 'card' ||
                      buyPaymentId === 'apple_pay' ||
                      buyPaymentId === 'google_pay') ? (
                    <div className="rounded-2xl bg-[#F7F8FC] dark:bg-white/[0.03] p-4 border border-black/5 dark:border-white/8 space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#5D5FEF]/15 text-[#5D5FEF]">
                            {buyPaymentId === 'card' ? (
                              <CreditCard className="h-4 w-4" />
                            ) : (
                              <Smartphone className="h-4 w-4" />
                            )}
                          </span>
                          <div>
                            <div className="font-bold text-[#04020D] dark:text-white">
                              {buyPaymentId === 'apple_pay'
                                ? 'Apple Pay Express Checkout'
                                : buyPaymentId === 'google_pay'
                                ? 'Google Pay Express Checkout'
                                : 'Visa / Mastercard 3D Secure Desk'}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Merchant: {settings.merchantName}
                            </div>
                          </div>
                        </div>
                        <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono-num text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                          {activeOrder.fromAmount} {activeOrder.fromCurrency}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 rounded-xl bg-white dark:bg-black/30 px-3 py-2 border border-black/8 dark:border-white/10">
                        <div>
                          <div className="text-[10px] text-slate-500">
                            Order Payment Reference
                          </div>
                          <div className="font-mono-num font-bold text-[#04020D] dark:text-white">
                            {activeOrder.id}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText('ordref', activeOrder.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#5D5FEF]/10 px-2.5 py-1 text-[11px] font-bold text-[#5D5FEF] dark:text-[#C5B5FF] cursor-pointer"
                        >
                          {copiedKey === 'ordref' ? 'Copied' : 'Copy Ref'}
                        </button>
                      </div>

                      {settings.cardPaymentLink ? (
                        <a
                          href={settings.cardPaymentLink}
                          target="_blank"
                          rel="noreferrer"
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] py-2.5 text-xs font-bold text-white shadow-md transition-colors"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Open {activeOrder.paymentMethod} Checkout ({activeOrder.fromAmount}{' '}
                          {activeOrder.fromCurrency})
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onSendChat(
                              activeOrder.id,
                              'user',
                              `Please send the ${activeOrder.paymentMethod} payment link for ${activeOrder.fromAmount} ${activeOrder.fromCurrency} (Order ${activeOrder.id}).`
                            )
                          }
                          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] py-2.5 text-xs font-bold text-white shadow-md transition-colors cursor-pointer"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          Request {activeOrder.paymentMethod} Payment Link in Live Chat
                        </button>
                      )}

                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Complete your {activeOrder.paymentMethod} payment using the checkout link shared by the Seller Desk, then upload your payment receipt screenshot below.
                      </p>
                    </div>
                  ) : activeOrder.mode === 'buy' &&
                    (buyPaymentId === 'sepa' || buyPaymentId === 'bank_wire') ? (
                    <div className="rounded-2xl bg-[#F7F8FC] dark:bg-white/[0.03] p-4 border border-black/5 dark:border-white/8 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#04020D] dark:text-white">
                          <Building2 className="h-4 w-4 text-[#5D5FEF]" />
                          {buyPaymentId === 'sepa'
                            ? 'SEPA Instant Bank Transfer Details'
                            : 'Bank Wire / Local Transfer Details'}
                        </span>
                        <span className="font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                          {activeOrder.fromAmount} {activeOrder.fromCurrency}
                        </span>
                      </div>

                      {(buyPaymentId === 'sepa'
                        ? [
                            {
                              key: 'ben',
                              label: 'Beneficiary Name',
                              value: settings.bankAccountName || settings.merchantName,
                            },
                            {
                              key: 'iban',
                              label: 'SEPA IBAN',
                              value: settings.sepaIban || 'DE89 3704 0044 0532 0130 00',
                            },
                            {
                              key: 'bic',
                              label: 'BIC / SWIFT',
                              value: settings.sepaBic || 'COBADEFFXXX',
                            },
                            {
                              key: 'ref',
                              label: 'Transfer Reference (Required)',
                              value: activeOrder.id,
                            },
                          ]
                        : [
                            {
                              key: 'bank',
                              label: 'Bank Name',
                              value: settings.bankName || 'Partner Escrow Settlement Bank',
                            },
                            {
                              key: 'holder',
                              label: 'Account Holder',
                              value: settings.bankAccountName || settings.merchantName,
                            },
                            {
                              key: 'acc',
                              label: 'Account Number',
                              value: settings.bankAccountNumber || '50200084192045',
                            },
                            {
                              key: 'ifsc',
                              label: 'IFSC / SWIFT Code',
                              value: settings.bankIfscOrBic || 'HDFC0000240',
                            },
                            {
                              key: 'ref',
                              label: 'Transfer Reference (Required)',
                              value: activeOrder.id,
                            },
                          ]
                      ).map((row) => (
                        <div
                          key={row.key}
                          className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-black/30 px-3 py-1.5 border border-black/8 dark:border-white/10"
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] text-slate-500">{row.label}</div>
                            <div className="truncate font-mono-num font-semibold text-[#04020D] dark:text-white">
                              {row.value}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyText(row.key, row.value)}
                            className="shrink-0 text-[#5D5FEF] dark:text-[#C5B5FF] font-bold cursor-pointer"
                          >
                            {copiedKey === row.key ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      ))}

                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Transfer exact amount with reference <strong>{activeOrder.id}</strong> and upload the transfer confirmation slip below.
                      </p>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-center gap-4 rounded-2xl bg-[#F7F8FC] dark:bg-white/[0.03] p-3 border border-black/5 dark:border-white/8">
                      {qrDataUrl ? (
                        <img
                          src={qrDataUrl}
                          alt="Crypto Deposit QR"
                          className="h-28 w-28 rounded-xl bg-white p-1.5 shrink-0"
                        />
                      ) : (
                        <div className="h-28 w-28 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                          <QrCode className="h-12 w-12 text-[#5D5FEF]" />
                        </div>
                      )}
                      <div className="w-full space-y-2 text-xs min-w-0">
                        <div>
                          <div className="text-[11px] text-slate-500">
                            {activeOrder.fromCurrency === 'USDT' ||
                            activeOrder.fromCurrency === 'TRX'
                              ? 'TRC-20 (TRON) Deposit Address'
                              : activeOrder.fromCurrency === 'BNB'
                              ? 'BNB Smart Chain (BEP-20) Deposit Address'
                              : activeOrder.fromCurrency === 'BTC'
                              ? 'Bitcoin (BTC) Deposit Address'
                              : `${activeOrder.fromCurrency} Deposit Address`}
                          </div>
                          <div className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-black/30 px-2.5 py-1.5 border border-black/8 dark:border-white/10 mt-1">
                            <span className="truncate font-mono-num font-semibold text-[#04020D] dark:text-white">
                              {depositAddress}
                            </span>
                            <button
                              type="button"
                              onClick={() => copyText('dep', depositAddress)}
                              className="shrink-0 text-[#5D5FEF] dark:text-[#C5B5FF] font-bold cursor-pointer"
                            >
                              {copiedKey === 'dep' ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Scan QR or copy address to send exact{' '}
                          <strong className="text-[#04020D] dark:text-white">
                            {activeOrder.fromAmount} {activeOrder.fromCurrency}
                          </strong>
                          , then upload transfer screenshot below.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Upload Payment Slip Form */}
                <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#04020D] dark:text-white flex items-center gap-1.5">
                      <Upload className="h-4 w-4 text-[#5D5FEF]" />
                      Step 2: Upload Payment Slip / Screenshot
                    </span>
                  </div>

                  <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-black/15 dark:border-white/15 bg-[#F7F8FC] dark:bg-white/[0.02] p-4 text-center cursor-pointer hover:border-[#5D5FEF] transition-colors">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFileSelect}
                      className="hidden"
                    />
                    {proofPreview ? (
                      <div className="space-y-2">
                        <img
                          src={proofPreview}
                          alt="Payment Proof Preview"
                          className="mx-auto max-h-36 rounded-xl object-contain"
                        />
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-500">
                          <FileCheck2 className="h-3.5 w-3.5" /> Slip ready — click to change
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1 py-2">
                        <Upload className="mx-auto h-6 w-6 text-[#5D5FEF]" />
                        <div className="text-xs font-semibold text-[#04020D] dark:text-white">
                          Click to upload payment screenshot
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {activeOrder.mode !== 'buy'
                            ? 'PNG, JPG or blockchain transfer confirmation screenshot'
                            : buyPaymentId === 'upi'
                            ? 'PNG, JPG or Screenshot from GPay / PhonePe / Paytm'
                            : buyPaymentId === 'sepa' || buyPaymentId === 'bank_wire'
                            ? 'PNG, JPG or Bank Transfer / SEPA receipt screenshot'
                            : `PNG, JPG or ${activeOrder.paymentMethod} payment confirmation receipt`}
                        </div>
                      </div>
                    )}
                  </label>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      {buyPaymentId === 'upi'
                        ? 'UTR / UPI Reference Number (Optional but recommended)'
                        : buyPaymentId === 'sepa' || buyPaymentId === 'bank_wire'
                        ? 'Bank Transfer Reference / UTR / Wire ID (Optional)'
                        : 'Payment Authorization / Transaction Ref ID (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={utrNumber}
                      onChange={(e) => setUtrNumber(e.target.value)}
                      placeholder="e.g. 431298451209"
                      className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] px-3 py-2 font-mono-num text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                    />
                  </div>

                  {submitError && (
                    <p className="text-xs font-semibold text-rose-500">{submitError}</p>
                  )}

                  <button
                    type="button"
                    disabled={!proofPreview || submitting}
                    onClick={handleSubmitProof}
                    className="w-full rounded-2xl bg-[#5D5FEF] hover:bg-[#6E70FF] disabled:opacity-45 py-3 text-sm font-bold text-white shadow-lg shadow-[#5D5FEF]/30 transition-all cursor-pointer"
                  >
                    {submitting
                      ? 'Submitting Proof...'
                      : 'I Have Paid — Submit Payment Proof'}
                  </button>
                </div>
              </div>
            )}

            {/* Customer Transaction Cancel Option (Available before completion, including after payment slip upload) */}
            {!isCompleted && !isCancelled && (
              <div className="pt-1">
                {!confirmCancel ? (
                  <button
                    type="button"
                    onClick={() => setConfirmCancel(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/5 hover:bg-rose-500/15 py-2.5 text-xs font-bold text-rose-500 transition-colors cursor-pointer"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Cancel Transaction
                  </button>
                ) : (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 space-y-2">
                    <div className="text-xs font-bold text-rose-600 dark:text-rose-300">
                      Are you sure you want to cancel this order?
                    </div>
                    <input
                      type="text"
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Optional reason (e.g. Changed amount, Paying later)"
                      className="w-full rounded-lg border border-black/10 dark:border-white/15 bg-white dark:bg-[#11101D] px-2.5 py-1.5 text-xs text-[#04020D] dark:text-white outline-none"
                    />
                    {submitError && (
                      <p className="text-xs font-semibold text-rose-500">{submitError}</p>
                    )}
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleCancelTransaction}
                        className="flex-1 rounded-lg bg-rose-600 hover:bg-rose-500 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        {submitting ? 'Cancelling...' : 'Yes, Cancel Order'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(false)}
                        className="flex-1 rounded-lg border border-black/10 dark:border-white/15 bg-white dark:bg-white/5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Keep Order
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Live Binance P2P Style Chat */}
          <div className="lg:col-span-5">
            <OrderChatBox
              messages={activeOrder.messages || []}
              currentRole="user"
              onSendMessage={(text, img) =>
                onSendChat(activeOrder.id, 'user', text, img)
              }
              onPreviewImage={setLightboxSrc}
            />
          </div>
        </div>
      </div>

      {/* Image Lightbox */}
      {lightboxSrc && (
        <div
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 cursor-pointer"
        >
          <img
            src={lightboxSrc}
            alt="Proof Preview"
            className="max-h-[88vh] max-w-full rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
