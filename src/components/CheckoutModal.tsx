import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileCheck2,
  Loader2,
  QrCode,
  ShieldCheck,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import type { OrderRecord, P2PSettings } from '../data/currencies';
import { compressImageFile } from '../utils/imageUtils';
import type { CheckoutDraft } from './ExchangeWidget';
import { OrderChatBox } from './OrderChatBox';

interface CheckoutModalProps {
  draft: CheckoutDraft | null;
  activeOrder: OrderRecord | null;
  settings: P2PSettings;
  onClose: () => void;
  onCreateOrder: (order: OrderRecord) => Promise<OrderRecord>;
  onUploadProof: (orderId: string, proofImage: string, utrNumber: string) => Promise<void>;
  onSendChat: (orderId: string, sender: 'user' | 'admin', text: string, image?: string) => Promise<void>;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  draft,
  activeOrder,
  settings,
  onClose,
  onCreateOrder,
  onUploadProof,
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

  const hasCustomUploadedQr = Boolean(
    settings.upiQrImage && settings.upiQrImage !== '/upi-qr.jpg'
  );

  const upiPayUri =
    activeOrder?.mode === 'buy'
      ? `upi://pay?pa=${encodeURIComponent(settings.upiId.trim()).replace(
          /%40/g,
          '@'
        )}&pn=${encodeURIComponent(settings.merchantName)}&am=${activeOrder.fromAmount.toFixed(
          2
        )}&cu=${activeOrder.fromCurrency}&tn=${encodeURIComponent(
          `Order ${activeOrder.id}`
        )}`
      : '';

  // Generate scannable QR for UPI (buy, with exact order amount) or Crypto Deposit Address (sell/swap)
  useEffect(() => {
    if (!activeOrder) return;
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
    upiPayUri,
    trc20Address,
    evmAddress,
    btcAddress,
  ]);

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
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto">
        <div className="w-full max-w-lg rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#11101D] p-6 shadow-2xl">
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
  const isRejected = activeOrder.status === 'rejected';
  const isAwaiting = activeOrder.status === 'awaiting_payment';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#11101D] p-5 sm:p-6 shadow-2xl my-4">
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
                    <Loader2 className="h-3 w-3 animate-spin" /> Verifying Payment Proof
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

            {/* Verifying State */}
            {isVerifying && (
              <div className="rounded-2xl border border-[#5D5FEF]/30 bg-[#5D5FEF]/10 p-5 space-y-3">
                <div className="flex items-center gap-2 text-[#5D5FEF] dark:text-[#C5B5FF] font-display text-base font-bold">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Waiting for Payment Verification
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Your payment proof has been submitted to the Escrow Desk. Once payment receipt is confirmed, your{' '}
                  <strong>
                    {activeOrder.toAmount} {activeOrder.toCurrency}
                  </strong>{' '}
                  will be dispatched and status will update here automatically.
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
            )}

            {/* Awaiting Payment OR Rejected (Allow Payment + Upload Proof) */}
            {(isAwaiting || isRejected) && (
              <div className="space-y-4">
                {isRejected && activeOrder.adminNote && (
                  <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
                    <strong>Verification Note:</strong> {activeOrder.adminNote} — Please upload a clear payment slip below.
                  </div>
                )}

                {/* Merchant Payment Instructions */}
                <div className="rounded-2xl border border-black/10 dark:border-white/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#04020D] dark:text-white flex items-center gap-1.5">
                      <QrCode className="h-4 w-4 text-[#5D5FEF]" />
                      {activeOrder.mode === 'buy'
                        ? `Step 1: Pay ${activeOrder.fromAmount} ${activeOrder.fromCurrency}`
                        : `Step 1: Send ${activeOrder.fromAmount} ${activeOrder.fromCurrency}`}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-500">
                      {activeOrder.paymentMethod}
                    </span>
                  </div>

                  {activeOrder.mode === 'buy' ? (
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
                          PNG, JPG or Screenshot from GPay / PhonePe / Paytm
                        </div>
                      </div>
                    )}
                  </label>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      UTR / Reference Number (Optional but recommended)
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
