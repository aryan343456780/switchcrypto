import type { OrderRecord } from '../data/currencies';

export type TelegramEventType =
  | 'new_order'
  | 'proof_uploaded'
  | 'appeal_filed'
  | 'order_cancelled'
  | 'support_chat'
  | 'test';

export interface SupportAlertPayload {
  ticketId: string;
  senderName: string;
  senderEmail?: string;
  message: string;
}

export function formatOrderTelegramText(
  event: TelegramEventType,
  order?: Partial<OrderRecord>,
  support?: SupportAlertPayload
): string {
  if (event === 'test') {
    return (
      '✅ SwitchCrypto Telegram Channel Connected!\n' +
      'You will now receive instant alerts here whenever a customer places an order, uploads payment proof, files an appeal, or messages the Help Support Chatbot.'
    );
  }

  if (event === 'support_chat') {
    return [
      '💬 New Help Chatbot Support Message — SwitchCrypto',
      `Ticket: ${support?.ticketId || 'N/A'}`,
      `Customer: ${support?.senderName || 'Visitor'}${
        support?.senderEmail ? ` (${support.senderEmail})` : ''
      }`,
      `Message: ${support?.message || ''}`,
      'Reply in Admin Panel: https://switchcrypto.onrender.com/admin',
    ].join('\n');
  }

  const headerMap: Record<
    Exclude<TelegramEventType, 'test' | 'support_chat'>,
    string
  > = {
    new_order: '🔔 New Order Placed — SwitchCrypto',
    proof_uploaded: '📸 Payment Proof Uploaded — Needs Review',
    appeal_filed: '⚖️ Escrow Appeal Filed — Urgent Review',
    order_cancelled: '❌ Order Cancelled by Buyer',
  };

  const lines = [
    headerMap[event],
    `Order ID: ${order?.id || 'N/A'}`,
    `Mode: ${(order?.mode || 'buy').toUpperCase()} via ${order?.paymentMethod || 'N/A'}`,
    `Amount: ${order?.fromAmount ?? ''} ${order?.fromCurrency ?? ''} → ${order?.toAmount ?? ''} ${order?.toCurrency ?? ''} (${order?.network || ''})`,
    `Customer: ${order?.buyerEmail || order?.buyerUid || 'Guest'}`,
  ];

  if (order?.walletAddress) {
    lines.push(`Wallet / Payout: ${order.walletAddress}`);
  }
  if (event === 'proof_uploaded' && order?.utrNumber) {
    lines.push(`UTR / Ref: ${order.utrNumber}`);
  }
  if (event === 'appeal_filed' && order?.appealReason) {
    lines.push(`Appeal Reason: ${order.appealReason}`);
  }
  if (event === 'order_cancelled' && order?.cancelReason) {
    lines.push(`Cancel Reason: ${order.cancelReason}`);
  }

  lines.push('Manage in Admin: https://switchcrypto.onrender.com/admin');
  return lines.join('\n');
}

export async function sendTelegramWebhook(
  webhookUrl: string,
  event: TelegramEventType,
  text: string,
  order?: Partial<OrderRecord>
): Promise<void> {
  const url = webhookUrl.trim();
  if (!url) return;

  const payload = {
    event,
    text,
    orderId: order?.id || '',
    status: order?.status || '',
    buyerEmail: order?.buyerEmail || '',
    fromAmount: order?.fromAmount ?? 0,
    fromCurrency: order?.fromCurrency || '',
    toAmount: order?.toAmount ?? 0,
    toCurrency: order?.toCurrency || '',
    network: order?.network || '',
    paymentMethod: order?.paymentMethod || '',
    timestamp: new Date().toISOString(),
  };

  if (url.includes('script.google.com')) {
    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
    return;
  }

  try {
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    await fetch(url, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
    });
  }
}

export async function sendDirectTelegramMessage(
  botToken: string,
  chatId: string,
  text: string
): Promise<void> {
  const token = botToken.trim();
  const chat = chatId.trim();
  if (!token || !chat) {
    throw new Error('Bot Token and Channel / Chat ID are required.');
  }

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chat,
      text,
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(
      `Telegram API error (${res.status}): ${
        body || 'Check Bot Token and Channel / Chat ID (make sure bot is Admin in channel).'
      }`
    );
  }
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  var BOT_TOKEN = "PASTE_YOUR_BOT_TOKEN_HERE";
  // For Telegram Channel, use "@yourchannelusername" OR "-100xxxxxxxxxx" (and add your bot as Channel Admin)
  var CHAT_ID = "PASTE_CHANNEL_OR_CHAT_ID_HERE";
  var data = JSON.parse(e.postData.contents || "{}");
  var text = data.text || "New SwitchCrypto Alert";
  UrlFetchApp.fetch("https://api.telegram.org/bot" + BOT_TOKEN + "/sendMessage", {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ chat_id: CHAT_ID, text: text })
  });
  return ContentService.createTextOutput("ok");
}`;
