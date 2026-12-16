import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Headphones,
  MessageCircleQuestion,
  RotateCcw,
  Send,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import type { SupportTicket } from '../data/currencies';

interface HelpChatWidgetProps {
  ticket: SupportTicket | null;
  userEmail: string | null;
  onSendMessage: (
    text: string,
    guestName?: string,
    guestEmail?: string
  ) => Promise<void>;
  onResetTicket: () => void;
}

const QUICK_TOPICS = [
  {
    label: 'Buy USDT via UPI / Card',
    prompt: 'How do I buy USDT with UPI or Card?',
    instantAnswer:
      'Choose INR → USDT in the calculator, pick BEP-20 ($0.05 fee) or TRC-20 ($1.00 fee), select UPI Instant or Visa/Mastercard, sign in with Google, enter your wallet address, pay, and upload your receipt!',
  },
  {
    label: '30-Min Escrow & Appeal',
    prompt: 'How does the 30-minute timer and Appeal work?',
    instantAnswer:
      'After uploading your payment slip, a 30-minute countdown starts. If crypto is not released within 30 minutes, "File Appeal to Escrow Desk" unlocks automatically so an Escrow Officer reviews your proof.',
  },
  {
    label: 'BEP-20 vs TRC-20 Fees',
    prompt: 'What is the network fee for BEP-20 and TRC-20?',
    instantAnswer:
      'SwitchCrypto charges 0% service fee. Only the real blockchain network fee applies: $0.05 on BEP-20 (BSC) and $1.00 on TRC-20 (TRON).',
  },
  {
    label: 'Talk to Live Support',
    prompt: 'Hi, I need live customer support for my transaction.',
    instantAnswer: '',
  },
];

export const HelpChatWidget: React.FC<HelpChatWidgetProps> = ({
  ticket,
  userEmail,
  onSendMessage,
  onResetTicket,
}) => {
  const [open, setOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [localFaqMsgs, setLocalFaqMsgs] = useState<
    Array<{ id: string; sender: 'customer' | 'bot'; text: string; time: string }>
  >([]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (userEmail && !emailInput) {
      setEmailInput(userEmail);
    }
  }, [userEmail, emailInput]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, ticket?.messages?.length, localFaqMsgs.length]);

  const sendLive = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;
    setError('');
    setSending(true);
    try {
      await onSendMessage(
        trimmed,
        nameInput.trim() || undefined,
        (userEmail || emailInput).trim() || undefined
      );
      setMessageInput('');
    } catch (err: any) {
      setError(err?.message || 'Unable to send message. Please retry.');
    } finally {
      setSending(false);
    }
  };

  const handleQuickTopic = async (topic: (typeof QUICK_TOPICS)[number]) => {
    if (topic.instantAnswer && !ticket) {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLocalFaqMsgs((prev) => [
        ...prev,
        { id: `q-${Date.now()}`, sender: 'customer', text: topic.prompt, time: now },
        { id: `a-${Date.now() + 1}`, sender: 'bot', text: topic.instantAnswer, time: now },
      ]);
      return;
    }
    await sendLive(topic.prompt);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendLive(messageInput);
  };

  const messages = ticket?.messages || localFaqMsgs;

  return (
    <div className="fixed bottom-4 right-4 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Help Support Chatbot"
          className="group flex items-center gap-2 rounded-full bg-gradient-to-r from-[#5D5FEF] to-[#746BFF] hover:from-[#6A6CFF] hover:to-[#857DFF] px-4 py-3 text-sm font-bold text-white shadow-2xl shadow-[#5D5FEF]/40 transition-all hover:scale-105 active:scale-95 cursor-pointer"
        >
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          <MessageCircleQuestion className="h-5 w-5" />
          <span>Help</span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-[370px] rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#11101D] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-[#5D5FEF] to-[#746BFF] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white/20">
                <Headphones className="h-5 w-5" />
              </div>
              <div>
                <div className="font-display text-sm font-bold leading-tight">
                  Help — Customer Support
                </div>
                <div className="text-[11px] text-white/85 flex items-center gap-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  {ticket ? `Ticket ${ticket.id} • Live` : 'Online • Telegram Connected'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {ticket && (
                <button
                  type="button"
                  title="Start New Support Chat"
                  onClick={() => {
                    onResetTicket();
                    setLocalFaqMsgs([]);
                  }}
                  className="rounded-xl p-1.5 text-white/80 hover:bg-white/15 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                aria-label="Close Help Chatbot"
                onClick={() => setOpen(false)}
                className="rounded-xl p-1.5 text-white/80 hover:bg-white/15 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F7F8FC] dark:bg-[#0B0A14] min-h-[260px] max-h-[380px]">
            {/* Welcome Card */}
            <div className="rounded-2xl border border-black/8 dark:border-white/10 bg-white dark:bg-[#161524] p-3 text-xs space-y-2">
              <div className="flex items-center gap-1.5 font-bold text-[#04020D] dark:text-white">
                <Bot className="h-4 w-4 text-[#5D5FEF]" />
                Hi! How can SwitchCrypto Help you today?
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Pick a quick topic or type a message below — your message is forwarded instantly to our Support Desk &amp; Telegram channel.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_TOPICS.map((topic) => (
                  <button
                    key={topic.label}
                    type="button"
                    disabled={sending}
                    onClick={() => handleQuickTopic(topic)}
                    className="rounded-xl border border-[#5D5FEF]/25 bg-[#5D5FEF]/8 hover:bg-[#5D5FEF]/15 px-2.5 py-1 text-[11px] font-semibold text-[#5D5FEF] dark:text-[#C5B5FF] transition-colors cursor-pointer"
                  >
                    {topic.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Visitor Info (only if not signed in & no active ticket yet) */}
            {!ticket && !userEmail && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your Name (optional)"
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#161524] px-2.5 py-1.5 text-[11px] text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                />
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Email (for follow-up)"
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#161524] px-2.5 py-1.5 text-[11px] text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
                />
              </div>
            )}

            {/* Chat Messages */}
            {messages.map((msg) => {
              const isCustomer = msg.sender === 'customer';
              const isAdminReply = msg.sender === 'admin';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                >
                  <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                    {isCustomer ? (
                      <>
                        <User className="h-3 w-3 text-emerald-500" />
                        <span>You</span>
                      </>
                    ) : isAdminReply ? (
                      <>
                        <ShieldCheck className="h-3 w-3 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400">
                          Support Agent
                        </span>
                      </>
                    ) : (
                      <>
                        <Bot className="h-3 w-3 text-[#5D5FEF]" />
                        <span>Help Bot</span>
                      </>
                    )}
                    <span>• {msg.time}</span>
                  </div>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm ${
                      isCustomer
                        ? 'bg-[#5D5FEF] text-white rounded-br-sm'
                        : isAdminReply
                        ? 'bg-emerald-500/12 border border-emerald-500/30 text-[#04020D] dark:text-emerald-100 rounded-bl-sm'
                        : 'bg-white dark:bg-[#181726] text-[#04020D] dark:text-slate-100 border border-black/8 dark:border-white/10 rounded-bl-sm'
                    }`}
                  >
                    <p className="break-words">{msg.text}</p>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-black/8 dark:border-white/10 bg-white dark:bg-[#11101D] p-2.5 space-y-1.5"
          >
            {error && <p className="text-[11px] font-semibold text-rose-500 px-1">{error}</p>}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Ask a question or message support..."
                className="flex-1 rounded-xl border border-black/10 dark:border-white/12 bg-[#F7F8FC] dark:bg-white/[0.04] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:border-[#5D5FEF]"
              />
              <button
                type="submit"
                disabled={!messageInput.trim() || sending}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] disabled:opacity-45 text-white cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
