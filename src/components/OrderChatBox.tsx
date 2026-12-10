import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Send, ShieldCheck, User } from 'lucide-react';
import type { ChatMessage } from '../data/currencies';
import { compressImageFile } from '../utils/imageUtils';

interface OrderChatBoxProps {
  messages: ChatMessage[];
  currentRole: 'user' | 'admin';
  onSendMessage: (text: string, image?: string) => void;
  onPreviewImage?: (src: string) => void;
}

export const OrderChatBox: React.FC<OrderChatBoxProps> = ({
  messages,
  currentRole,
  onSendMessage,
  onPreviewImage,
}) => {
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setText('');
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      onSendMessage('Shared an image attachment', dataUrl);
    } catch {
      // ignore invalid file
    }
    e.target.value = '';
  };

  return (
    <div className="flex h-full min-h-[340px] max-h-[460px] flex-col rounded-2xl border border-black/10 dark:border-white/10 bg-[#F7F8FC] dark:bg-[#0B0A14] overflow-hidden">
      <div className="flex items-center justify-between border-b border-black/8 dark:border-white/8 bg-white dark:bg-[#131220] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-bold text-[#04020D] dark:text-white">
            {currentRole === 'user' ? 'Live P2P Order Chat (Seller Desk)' : 'Buyer Order Chat'}
          </span>
        </div>
        <span className="text-[10px] font-medium text-slate-400">
          {messages.length} msgs
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        {messages.map((msg) => {
          if (msg.sender === 'system') {
            return (
              <div key={msg.id} className="flex justify-center">
                <div className="max-w-[90%] rounded-xl bg-black/5 dark:bg-white/[0.06] px-3 py-1.5 text-center text-[11px] text-slate-600 dark:text-slate-300">
                  {msg.text}
                </div>
              </div>
            );
          }

          if (msg.sender === 'escrow') {
            return (
              <div key={msg.id} className="flex flex-col items-start">
                <div className="mb-1 flex items-center gap-1 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  <ShieldCheck className="h-3 w-3" />
                  <span>OFFICIAL ESCROW DESK</span>
                  <span className="font-normal text-slate-400">• {msg.time}</span>
                </div>
                <div className="max-w-[90%] rounded-2xl rounded-bl-sm border border-amber-500/35 bg-amber-500/12 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950 dark:text-amber-100 shadow-sm">
                  {msg.image && (
                    <img
                      src={msg.image}
                      alt="Escrow Attachment"
                      onClick={() => onPreviewImage?.(msg.image!)}
                      className="mb-2 max-h-40 w-auto rounded-xl object-cover cursor-pointer border border-amber-500/20"
                    />
                  )}
                  <p className="break-words font-medium">{msg.text}</p>
                </div>
              </div>
            );
          }

          const isMe = msg.sender === currentRole;
          const isAdminMsg = msg.sender === 'admin';

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
            >
              <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                {isAdminMsg ? (
                  <>
                    <ShieldCheck className="h-3 w-3 text-[#5D5FEF]" />
                    <span>Seller Desk</span>
                  </>
                ) : (
                  <>
                    <User className="h-3 w-3 text-emerald-500" />
                    <span>Buyer</span>
                  </>
                )}
                <span>• {msg.time}</span>
              </div>

              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow-sm ${
                  isMe
                    ? 'bg-[#5D5FEF] text-white rounded-br-sm'
                    : 'bg-white dark:bg-[#181726] text-[#04020D] dark:text-slate-100 border border-black/8 dark:border-white/10 rounded-bl-sm'
                }`}
              >
                {msg.image && (
                  <img
                    src={msg.image}
                    alt="Attachment"
                    onClick={() => onPreviewImage?.(msg.image!)}
                    className="mb-2 max-h-40 w-auto rounded-xl object-cover cursor-pointer border border-white/15"
                  />
                )}
                {msg.text && <p className="break-words">{msg.text}</p>}
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-black/8 dark:border-white/8 bg-white dark:bg-[#131220] p-2.5"
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleImagePick}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          title="Attach screenshot"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-black/10 dark:border-white/10 text-slate-500 hover:text-[#5D5FEF] hover:border-[#5D5FEF] transition-colors cursor-pointer"
        >
          <ImagePlus className="h-4 w-4" />
        </button>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={
            currentRole === 'user'
              ? 'Message Seller Desk about your payment...'
              : 'Reply to buyer...'
          }
          className="w-full rounded-xl bg-[#F7F8FC] dark:bg-white/[0.04] px-3 py-2 text-xs text-[#04020D] dark:text-white outline-none focus:ring-1 focus:ring-[#5D5FEF]"
        />
        <button
          type="submit"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#5D5FEF] hover:bg-[#6E70FF] text-white transition-colors cursor-pointer"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
};
