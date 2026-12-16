import type { OrderRecord, P2PSettings } from '../data/currencies';

export type AiDeskRole = 'help' | 'seller' | 'escrow';

export interface AiReplyContext {
  role: AiDeskRole;
  message: string;
  order?: Partial<OrderRecord>;
  ticketId?: string;
  settings: P2PSettings;
  recentHistory?: Array<{ role: string; text: string }>;
}

const VERIFY_WINDOW_MS = 30 * 60 * 1000;

export function detectEscrowTopic(message: string): boolean {
  return /\b(escrow|appeal|dispute|refund|fraud|scam|cheat|complaint|locked|hold|delayed|late|30\s*min)\b/i.test(
    message
  );
}

function isHindiOrHinglish(text: string): boolean {
  return /\b(kya|kaise|kab|kitna|kitne|kyu|kyun|paisa|paise|bhej|diya|kar|karo|milega|aayega|nahi|nhi|hai|ho|mera|mere|madad|bhai|sir|pe|se|me|ko|ka|ki|ke|abhi|ruk|cancel|payment)\b/i.test(
    text
  );
}

function buildBuiltinSmartReply(ctx: AiReplyContext): string {
  const msg = ctx.message.toLowerCase();
  const hinglish = isHindiOrHinglish(ctx.message);
  const ord = ctx.order;

  // 1. Order-specific Seller / Escrow Desk intelligence
  if ((ctx.role === 'seller' || ctx.role === 'escrow') && ord) {
    const orderTag = ord.id ? `Order ${ord.id}` : 'your order';
    const pair = `${ord.fromAmount ?? ''} ${ord.fromCurrency ?? ''} → ${
      ord.toAmount ?? ''
    } ${ord.toCurrency ?? ''} (${ord.network || 'Network'})`;

    if (ctx.role === 'escrow' || ord.status === 'appealed' || detectEscrowTopic(msg)) {
      if (ord.status === 'completed') {
        return hinglish
          ? `${orderTag} pehle hi complete ho chuka hai aur crypto aapke wallet me bhej diya gaya hai${
              ord.txHash ? ` (TxHash: ${ord.txHash})` : ''
            }.`
          : `${orderTag} is already completed and dispatched to your wallet${
              ord.txHash ? ` (TxHash: ${ord.txHash})` : ''
            }.`;
      }
      if (ord.status === 'appealed') {
        return hinglish
          ? `Escrow Desk par aapka ${orderTag} appeal active hai. Hamare Escrow Officer aapka payment slip${
              ord.utrNumber ? ` (UTR: ${ord.utrNumber})` : ''
            } verify kar rahe hain — verified hote hi ${ord.toAmount ?? ''} ${
              ord.toCurrency ?? ''
            } release kar diya jayega.`
          : `Your appeal for ${orderTag} is under active Escrow Review. Our Escrow Officer is auditing your payment proof${
              ord.utrNumber ? ` (Ref: ${ord.utrNumber})` : ''
            } and will release ${ord.toAmount ?? ''} ${
              ord.toCurrency ?? ''
            } once verified.`;
      }
      if (ord.status === 'verifying') {
        const anchor = ord.paidAtMs || ord.createdAtMs || Date.now();
        const remMins = Math.max(
          0,
          Math.ceil((anchor + VERIFY_WINDOW_MS - Date.now()) / 60000)
        );
        return hinglish
          ? `Aapka ${orderTag} (${pair}) SwitchCrypto Escrow Protection ke andar safe hai. Payment verification chal rahi hai${
              remMins > 0
                ? ` — ${remMins} min baad zarurat padne par File Appeal option khud unlock ho jayega`
                : ' — 30 min pure ho chuke hain, aap neeche File Appeal kar sakte hain'
            }.`
          : `${orderTag} (${pair}) is protected by SwitchCrypto Escrow. Verification is in progress${
              remMins > 0
                ? ` (${remMins}m remaining before the Appeal option unlocks)`
                : ' — the 30-minute window has elapsed so you may submit an Appeal below if needed'
            }.`;
      }
      return hinglish
        ? `SwitchCrypto Escrow tabhi crypto release karta hai jab exact payment (${ord.fromAmount ?? ''} ${
            ord.fromCurrency ?? ''
          }) confirm ho jaye. Payment proof upload karne ke baad 30-min verification timer aur Escrow Appeal protection active rehta hai.`
        : `SwitchCrypto Escrow protects every trade. Upload your payment proof after transferring ${
            ord.fromAmount ?? ''
          } ${ord.fromCurrency ?? ''}; your 30-minute protection timer starts automatically.`;
    }

    // Seller Desk queries
    if (/\b(utr|slip|proof|screenshot|upload|pay|qr|upi|bank|card|link)\b/i.test(msg)) {
      if (ord.status === 'awaiting_payment' || ord.status === 'rejected') {
        return hinglish
          ? `${orderTag} (${pair}) ke liye Step 1 me dikhe ${
              ord.paymentMethod || 'payment details'
            } par exact payment karein, phir Step 2 me payment screenshot aur UTR/Ref upload karke submit kar dein.`
          : `For ${orderTag} (${pair}), please complete payment using the ${
              ord.paymentMethod || 'payment details'
            } shown in Step 1, then upload your receipt screenshot and Ref/UTR ID in Step 2.`;
      }
      return hinglish
        ? `Aapka payment proof ${orderTag} ke liye mil chuka hai${
            ord.utrNumber ? ` (UTR: ${ord.utrNumber})` : ''
          }. Verification complete hote hi ${ord.toAmount ?? ''} ${
            ord.toCurrency ?? ''
          } aapke wallet par bhej diya jayega.`
        : `Your payment proof for ${orderTag} is already queued for verification${
            ord.utrNumber ? ` (Ref: ${ord.utrNumber})` : ''
          }. As soon as settlement is confirmed, ${ord.toAmount ?? ''} ${
            ord.toCurrency ?? ''
          } will be sent to your wallet.`;
    }

    if (/\b(time|long|fast|kab|delay|late|wait|status)\b/i.test(msg)) {
      return hinglish
        ? `${orderTag} abhi "${ord.status?.replace('_', ' ')}" stage me hai. Payment proof verify hote hi usually kuch hi minutes me ${
            ord.toAmount ?? ''
          } ${ord.toCurrency ?? ''} (${ord.network || ''}) transfer ho jata hai.`
        : `${orderTag} is currently "${ord.status?.replace(
            '_',
            ' '
          )}". Once payment settlement is confirmed, ${ord.toAmount ?? ''} ${
            ord.toCurrency ?? ''
          } is dispatched straight to your wallet.`;
    }

    if (/\b(cancel|stop|mistake|galat|wapas)\b/i.test(msg)) {
      return hinglish
        ? `Agar aap transaction rokna chahte hain toh left panel ke neeche "Cancel Transaction" button par click karke reason ke saath cancel kar sakte hain.`
        : `You can cancel this order anytime before completion using the "Cancel Transaction" button at the bottom of the left order panel.`;
    }

    return hinglish
      ? `Seller Desk: Aapka ${orderTag} (${pair}) active hai (Status: ${ord.status?.replace(
          '_',
          ' '
        )}). Agar aapne payment kar di hai toh screenshot + UTR upload karein, ya apna sawal batayein.`
      : `Seller Desk: ${orderTag} (${pair}) is currently ${ord.status?.replace(
          '_',
          ' '
        )}. Please let us know if you need help completing payment, uploading your receipt, or checking verification.`;
  }

  // 2. Help Desk general AI intents (check network fees before generic "kitna" rate matches)
  if (/\b(fee|fees|charge|bep|bep20|trc|trc20|erc|erc20|sol|network|gas)\b/i.test(msg)) {
    return hinglish
      ? `SwitchCrypto par Service & Processing fee bilkul 0% hai! Sirf real blockchain network fee lagti hai: BEP-20 par $0.05, SOL par $0.01, TRC-20 par $1.00, aur ERC-20 par $2.50.`
      : `Service & processing fees are 0%. Only the live blockchain network fee applies: BEP-20 ($0.05), SOL ($0.01), TRC-20 ($1.00), and ERC-20 ($2.50).`;
  }

  if (/\b(rate|price|kitna|kitne|cost|usdt|inr|card|upi)\b/i.test(msg)) {
    const tiers = ctx.settings.usdtTiers;
    const lowRate = tiers?.tier1kTo10k ?? 105.65;
    const highRate = tiers?.tierAbove200k ?? 95.05;
    return hinglish
      ? `USDT UPI rates amount ke hisab se auto-adjust hote hain: ₹1,000–₹9,999 par ₹${lowRate}/USDT se lekar ₹2,00,000+ par ₹${highRate}/USDT tak — aur Visa/Mastercard par rate 1% kam milta hai. Service fee bilkul 0% hai!`
      : `USDT rates automatically adjust by order size: from ₹${lowRate}/USDT under ₹10,000 down to ₹${highRate}/USDT for ₹2,00,000+ via UPI (and 1% lower on Visa/Mastercard), with 0% service fee!`;
  }

  if (/\b(cancel|stop|refund)\b/i.test(msg)) {
    return hinglish
      ? `Aap apna order "Orders" drawer ya payment screen ke neeche "Cancel Transaction" button se cancel kar sakte hain (payment slip upload karne ke baad bhi cancel option available hai jab tak order complete na ho).`
      : `You can cancel any active order before completion using the "Cancel Transaction" button inside your Order Room (available both before and after proof upload).`;
  }

  if (/\b(appeal|timer|30|escrow|safe|trust|verify)\b/i.test(msg)) {
    return hinglish
      ? `Payment slip upload karne ke baad 30-minute ka verification countdown chalta hai. Agar 30 min me crypto release na ho toh "File Appeal to Escrow Desk" khud unlock ho jata hai aur Escrow Officer turant review karta hai.`
      : `After uploading your payment slip, a 30-minute timer starts. If crypto has not arrived after 30 minutes, "File Appeal to Escrow Desk" unlocks automatically for priority Escrow Officer review.`;
  }

  if (/\b(login|sign|google|account|email)\b/i.test(msg)) {
    return hinglish
      ? `Security aur fake emails rokne ke liye SwitchCrypto par sirf verified Google Sign-In ("Continue with Google") chalta hai. Login karne ke baad aap instant order aur live chat kar sakte hain.`
      : `To prevent fake emails and secure your orders, please sign in using "Continue with Google" before starting an exchange.`;
  }

  if (/\b(how|buy|sell|swap|kaise|start)\b/i.test(msg)) {
    return hinglish
      ? `Order karne ke liye widget me Currency & Crypto chunein (jaise INR → USDT), network select karein (BEP-20 / TRC-20), payment method chunein, Google se sign in karein, wallet address daalein, payment karein aur receipt upload kar dein!`
      : `Select your currency and crypto in the widget (e.g. INR → USDT), choose a network (BEP-20 / TRC-20), pick your payment method, sign in with Google, enter your wallet address, pay, and upload your receipt.`;
  }

  const refTag = ctx.ticketId ? ` (Ticket ${ctx.ticketId})` : '';
  return hinglish
    ? `Dhanyavaad${refTag}! Aapka message hamari Support Team ko pahunch gaya hai. Aap UPI/Card rates, BEP-20/TRC-20 fees, order status, cancel ya 30-min Escrow appeal ke baare me pooch sakte hain — hamari team bhi yahi par jald reply karegi.`
    : `Thank you for contacting SwitchCrypto Support${refTag}! Our team has received your message and will reply right here shortly. Meanwhile, feel free to ask about USDT rates, BEP-20/TRC-20 fees, payment verification, cancellation, or Escrow appeals.`;
}

export async function generateAiDeskReply(
  ctx: AiReplyContext
): Promise<string> {
  const webhook = ctx.settings.aiWebhookUrl?.trim();
  if (webhook) {
    try {
      const systemContext =
        `You are the official SwitchCrypto P2P ${
          ctx.role === 'escrow'
            ? 'Escrow Resolution Officer'
            : ctx.role === 'seller'
            ? 'Seller Verification Desk'
            : 'Customer Support Specialist'
        }. ` +
        `Reply concisely (2-3 sentences), helpfully, and in the same language as the user (English, Hindi, or Hinglish). ` +
        `NEVER say "Admin" or mention Telegram. NEVER promise to release crypto without verified UTR/bank settlement. ` +
        `Facts: 0% service fee; BEP-20 fee $0.05, TRC-20 fee $1.00, SOL $0.01, ERC-20 $2.50; 30-min verification timer unlocks File Appeal; customer can Cancel Transaction before completion.`;

      const res = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          role: ctx.role,
          systemPrompt: systemContext,
          message: ctx.message,
          ticketId: ctx.ticketId || '',
          order: ctx.order
            ? {
                id: ctx.order.id,
                mode: ctx.order.mode,
                status: ctx.order.status,
                escrowStatus: ctx.order.escrowStatus,
                fromAmount: ctx.order.fromAmount,
                fromCurrency: ctx.order.fromCurrency,
                toAmount: ctx.order.toAmount,
                toCurrency: ctx.order.toCurrency,
                network: ctx.order.network,
                paymentMethod: ctx.order.paymentMethod,
                utrNumber: ctx.order.utrNumber,
              }
            : null,
          history: ctx.recentHistory || [],
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (res.ok) {
        const data = (await res.json().catch(() => null)) as
          | { reply?: string; text?: string }
          | null;
        const aiText = (data?.reply || data?.text || '').trim();
        if (aiText) return aiText;
      }
    } catch {
      // Fall back cleanly to built-in smart AI responder
    }
  }

  return buildBuiltinSmartReply(ctx);
}

export const AI_APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  var GEMINI_API_KEY = "PASTE_FREE_GEMINI_API_KEY_HERE"; // Get free at aistudio.google.com
  var body = JSON.parse(e.postData.contents || "{}");
  var prompt = (body.systemPrompt || "") +
    "\\nOrder Context: " + JSON.stringify(body.order || {}) +
    "\\nCustomer Message: " + (body.message || "");
  var url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + GEMINI_API_KEY;
  var res = UrlFetchApp.fetch(url, {
    method: "post",
    contentType: "application/json",
    payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
  });
  var json = JSON.parse(res.getContentText());
  var reply = (json.candidates && json.candidates[0] && json.candidates[0].content.parts[0].text) || "Thank you! Our team will assist you shortly.";
  return ContentService.createTextOutput(JSON.stringify({ reply: reply })).setMimeType(ContentService.MimeType.JSON);
}`;
