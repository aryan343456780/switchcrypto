import React from 'react';
import {
  AlertCircle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Gavel,
  Loader2,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { OrderRecord } from '../data/currencies';

interface OrdersDrawerProps {
  open: boolean;
  onClose: () => void;
  orders: OrderRecord[];
  onSelectOrder: (orderId: string) => void;
}

export const OrdersDrawer: React.FC<OrdersDrawerProps> = ({
  open,
  onClose,
  orders,
  onSelectOrder,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col border-l border-black/10 dark:border-white/10 bg-white dark:bg-[#0D0C17] p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-black/8 dark:border-white/10">
          <div>
            <h3 className="font-display text-lg font-bold text-[#04020D] dark:text-white">
              Order History & P2P Chats
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any order to upload proof, chat, or track payout
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex-1 overflow-y-auto space-y-3 pr-1">
          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="h-12 w-12 rounded-2xl bg-[#5D5FEF]/10 flex items-center justify-center text-[#5D5FEF] mb-3">
                <Clock className="h-6 w-6" />
              </div>
              <div className="text-sm font-semibold text-[#04020D] dark:text-white">
                No orders yet
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Create an order in the widget to upload your payment slip, chat with the Seller & Escrow Desk, and receive crypto.
              </p>
            </div>
          ) : (
            orders.map((order) => {
              const isCompleted = order.status === 'completed';
              const isVerifying = order.status === 'verifying';
              const isRejected = order.status === 'rejected';
              const isCancelled = order.status === 'cancelled';
              const isAppealed = order.status === 'appealed';
              return (
                <div
                  key={order.id}
                  onClick={() => {
                    onClose();
                    onSelectOrder(order.id);
                  }}
                  className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-white/[0.03] p-4 space-y-2.5 hover:border-[#5D5FEF]/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-lg bg-[#5D5FEF]/15 px-2 py-0.5 text-[11px] font-bold uppercase text-[#5D5FEF] dark:text-[#C5B5FF]">
                      {order.mode} • {order.id}
                    </span>
                    <span
                      className={`flex items-center gap-1 text-xs font-semibold ${
                        isCompleted
                          ? 'text-emerald-500'
                          : isVerifying
                          ? 'text-[#5D5FEF] dark:text-[#C5B5FF]'
                          : isAppealed
                          ? 'text-orange-500'
                          : isCancelled
                          ? 'text-slate-400'
                          : isRejected
                          ? 'text-rose-500'
                          : 'text-amber-500'
                      }`}
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                        </>
                      ) : isVerifying ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Verifying
                        </>
                      ) : isAppealed ? (
                        <>
                          <Gavel className="h-3.5 w-3.5" /> Appealed
                        </>
                      ) : isCancelled ? (
                        <>
                          <Ban className="h-3.5 w-3.5" /> Cancelled
                        </>
                      ) : isRejected ? (
                        <>
                          <AlertCircle className="h-3.5 w-3.5" /> Re-upload
                        </>
                      ) : (
                        <>
                          <Clock className="h-3.5 w-3.5" /> Pay & Upload
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center justify-between font-mono-num text-sm font-bold text-[#04020D] dark:text-white">
                    <span>
                      {order.fromAmount} {order.fromCurrency}
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                    <span className="text-emerald-500">
                      {order.toAmount} {order.toCurrency}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span>{order.paymentMethod}</span>
                    <span className="inline-flex items-center gap-1 text-[#5D5FEF] dark:text-[#C5B5FF] font-semibold">
                      <MessageSquare className="h-3 w-3" />
                      Open Order Room
                    </span>
                  </div>

                  {order.txHash && (
                    <div className="truncate font-mono-num text-[10px] text-slate-400 pt-1 border-t border-black/5 dark:border-white/5">
                      Tx: {order.txHash}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="pt-4 border-t border-black/8 dark:border-white/10 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          P2P Escrow & Manual Verification
        </div>
      </div>
    </div>
  );
};
