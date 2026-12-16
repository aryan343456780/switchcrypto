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
  return /\b(kya|kaise|kab|kitna|kitne|kyu|kyun|paisa|paise|bhej|bheju|bhejdu|diya|kar|karo|karu|karun|kardu|karna|chahiye|batao|bataiye|hua|milega|aayega|nahi|nhi|hai|ho|mera|mere|madad|bhai|sir|ji|haan|ha|pe|se|me|ko|ka|ki|ke|abhi|ruk|ruko|kaha|kahan|kidhar|koi|dekh|de|du|dun)\b/i.test(
    text
  );
}

function isPureGreetingOrPresenceCheck(msg: string): boolean {
  const cleaned = msg.trim().toLowerCase().replace(/[!?. ,]+$/g, '');
  if (
    /^(hi+|hello+|hey+|hii+|hy|hlo|hlw|namaste|namaskar|salam|salaam|good\s*(morning|afternoon|evening)|yo|bro|bhai|sir|hello\s*sir|hi\s*sir|hi\s*there|hello\s*there|hi\s*bhai)$/i.test(
      cleaned
    )
  ) {
    return true;
  }
  return /\b(online\s*ho|active\s*ho|are\s*you\s*(online|there)|anyone\s*there|koi\s*hai)\b/i.test(
    cleaned
  );
}

function buildPaymentDestinationHint(
  ord: Partial<OrderRecord>,
  settings: P2PSettings,
  hinglish: boolean
): string {
  const upiId = settings?.upiId || 'switchp2p@ptyes';
  const methodName = ord.paymentMethod || 'UPI';
  const methodId = ord.paymentMethodId || '';
  if (/upi/i.test(methodName) || methodId === 'upi') {
    return hinglish
      ? `upar diye gaye QR code ko scan karke ya UPI ID ${upiId} par pay karein`
      : `scan the QR code above or pay directly to UPI ID ${upiId}`;
  }
  if (/card/i.test(methodName) || methodId === 'card') {
    return hinglish
      ? `Step 1 me apni Visa/Mastercard card & OTP details complete karein`
      : `complete your Visa/Mastercard verification in Step 1`;
  }
  if (/bank|imps|neft|rtgs|sepa|wire/i.test(methodName) || methodId === 'bank_wire' || methodId === 'sepa') {
    return hinglish
      ? `Step 1 me dikhaye gaye Bank Account / IFSC details par transfer karein`
      : `transfer to the Bank Account / IFSC details shown in Step 1`;
  }
  return hinglish
    ? `Step 1 me diye gaye ${methodName} details par pay karein`
    : `pay using the ${methodName} details shown in Step 1`;
}

function buildBuiltinSmartReply(ctx: AiReplyContext): string {
  const msg = ctx.message.trim().toLowerCase();
  const hinglish = isHindiOrHinglish(ctx.message);
  const ord = ctx.order;

  // 1. Order-specific Seller / Escrow Desk intelligence
  if ((ctx.role === 'seller' || ctx.role === 'escrow') && ord) {
    const orderTag = ord.id ? `Order ${ord.id}` : 'your order';
    const payAmt = `${ord.fromAmount ?? ''} ${ord.fromCurrency ?? ''}`.trim();
    const recvAmt = `${ord.toAmount ?? ''} ${ord.toCurrency ?? ''}`.trim();
    const pair = `${payAmt} → ${recvAmt} (${ord.network || 'Network'})`;
    const payWhere = buildPaymentDestinationHint(ord, ctx.settings, hinglish);

    // 1a. Warm, direct greeting / "online ho?" answer
    if (ctx.role !== 'escrow' && isPureGreetingOrPresenceCheck(msg)) {
      if (ord.status === 'awaiting_payment' || ord.status === 'rejected') {
        return hinglish
          ? `Namaste! Haan, Seller Desk online hai. Aap ${orderTag} ke liye ${payAmt} pay kar sakte hain (${payWhere}) aur uske baad screenshot + UTR upload karein.`
          : `Hello! Yes, Seller Desk is online and ready for ${orderTag}. You can go ahead and pay ${payAmt} (${payWhere}), then upload your payment screenshot and UTR/Ref ID.`;
      }
      if (ord.status === 'verifying') {
        return hinglish
          ? `Namaste! Haan, hum online hain. Aapka ${orderTag} (${payAmt}) ka payment proof mil gaya hai — verification complete hote hi ${recvAmt} release kar diya jayega.`
          : `Hello! Yes, we're online. We have received your payment proof for ${orderTag} and are verifying it now before releasing ${recvAmt}.`;
      }
      if (ord.status === 'completed') {
        return hinglish
          ? `Namaste! Aapka ${orderTag} already complete ho chuka hai aur ${recvAmt} aapke wallet me bhej diya gaya hai.`
          : `Hello! Your ${orderTag} is completed and ${recvAmt} has already been sent to your wallet.`;
      }
    }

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
            } verify kar rahe hain — verified hote hi ${recvAmt} release kar diya jayega.`
          : `Your appeal for ${orderTag} is under active Escrow Review. Our Escrow Officer is auditing your payment proof${
              ord.utrNumber ? ` (Ref: ${ord.utrNumber})` : ''
            } and will release ${recvAmt} once verified.`;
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
        ? `SwitchCrypto Escrow tabhi crypto release karta hai jab exact payment (${payAmt}) confirm ho jaye. Payment proof upload karne ke baad 30-min verification timer aur Escrow Appeal protection active rehta hai.`
        : `SwitchCrypto Escrow protects every trade. Upload your payment proof after transferring ${payAmt}; your 30-minute protection timer starts automatically.`;
    }

    // 1b. Buyer asks if/where/how to pay ("payment karu", "can I pay", "kaha bheju") vs says "already paid"
    if (
      /\b(payment|pay|paying|paid|bhej|bheju|bhejdu|karu|karun|kardu|du|dun|qr|upi|bank|card|account|address|link|kaha|kahan|kidhar|utr|slip|proof|screenshot|receipt|upload|done)\b/i.test(
        msg
      )
    ) {
      const askingPermissionOrHow =
        /\b(karu|karun|kardu|kar\s*du|bheju|bhejdu|du|dun|kaha|kahan|kidhar|kaise|how|where|can\s*i\s*pay|should\s*i\s*pay|ready)\b/i.test(
          msg
        );
      const alreadyPaidSignal =
        !askingPermissionOrHow &&
        /\b(paid|kar\s*diya|kar\s*di|kardi|kardiya|bhej\s*diya|bhej\s*di|bhejdiya|sent|transfer\s*ho|ho\s*gaya|hogaya|uploaded|submitted|done)\b/i.test(
          msg
        );

      if (ord.status === 'awaiting_payment' || ord.status === 'rejected') {
        if (alreadyPaidSignal) {
          return hinglish
            ? `Great! Ab Step 2 me apna payment screenshot upload karein, 12-digit UTR/Reference number bharein, aur "I Have Paid — Submit Payment Proof" par click karein taaki turant verification shuru ho sake.`
            : `Great! Please upload your payment screenshot and enter the UTR/Reference ID in Step 2, then click "I Have Paid — Submit Payment Proof" so we can verify and release ${recvAmt}.`;
        }
        return hinglish
          ? `Haan bilkul! Aap abhi ${payAmt} pay kar sakte hain — ${payWhere}. Payment karte hi Step 2 me screenshot aur UTR upload kar dein, verify hote hi ${recvAmt} bhej diya jayega.`
          : `Yes, please go ahead and pay ${payAmt} now — ${payWhere}. Right after paying, upload your receipt screenshot and UTR/Ref ID in Step 2 to receive ${recvAmt}.`;
      }
      return hinglish
        ? `Aapka payment proof ${orderTag} ke liye mil chuka hai${
            ord.utrNumber ? ` (UTR: ${ord.utrNumber})` : ''
          }. Verification complete hote hi ${recvAmt} aapke wallet par bhej diya jayega.`
        : `Your payment proof for ${orderTag} is already queued for verification${
            ord.utrNumber ? ` (Ref: ${ord.utrNumber})` : ''
          }. As soon as settlement is confirmed, ${recvAmt} will be sent to your wallet.`;
    }

    // 1c. Buyer asks us to wait while they pay
    if (
      /\b(wait|ruk|ruko|minute|mins|sec|sending|doing|kr\s*rha|kar\s*raha|kar\s*rhi|kr\s*raha|time\s*do)\b/i.test(
        msg
      ) &&
      (ord.status === 'awaiting_payment' || ord.status === 'rejected')
    ) {
      return hinglish
        ? `Bilkul, koi jaldi nahi hai! Aap aaram se ${payAmt} pay karke screenshot aur UTR upload kar dein — ${orderTag} aapka intezaar kar raha hai.`
        : `No problem, take your time! Complete the ${payAmt} transfer whenever you're ready and upload the screenshot + UTR/Ref ID here.`;
    }

    if (/\b(time|long|fast|kab|delay|late|status|release|milega|aayega|verify|check)\b/i.test(msg)) {
      return hinglish
        ? `${orderTag} abhi "${ord.status?.replace('_', ' ')}" stage me hai. Payment proof verify hote hi usually kuch hi minutes me ${recvAmt} (${ord.network || ''}) transfer ho jata hai.`
        : `${orderTag} is currently "${ord.status?.replace(
            '_',
            ' '
          )}". Once payment settlement is confirmed, ${recvAmt} is dispatched straight to your wallet.`;
    }

    if (/\b(cancel|stop|mistake|galat|wapas)\b/i.test(msg)) {
      return hinglish
        ? `Agar aap transaction rokna chahte hain toh left panel ke neeche "Cancel Transaction" button par click karke reason ke saath cancel kar sakte hain.`
        : `You can cancel this order anytime before completion using the "Cancel Transaction" button at the bottom of the left order panel.`;
    }

    return hinglish
      ? `Seller Desk online hai (${orderTag}: ${payAmt} → ${recvAmt}). ${
          ord.status === 'awaiting_payment'
            ? `Payment karne ke liye ${payWhere}, phir screenshot + UTR upload karein.`
            : `Aapka order abhi "${ord.status?.replace('_', ' ')}" hai — koi bhi sawal ho toh pooch sakte hain.`
        }`
      : `Seller Desk is online (${orderTag}: ${payAmt} → ${recvAmt}). ${
          ord.status === 'awaiting_payment'
            ? `To complete payment, ${payWhere}, then upload your receipt + UTR in Step 2.`
            : `Your order status is currently "${ord.status?.replace('_', ' ')}". How can we help?`
        }`;
  }

  // 2. Help Desk general AI intents (greeting first, then network fees before rate matches)
  if (isPureGreetingOrPresenceCheck(msg)) {
    return hinglish
      ? `Namaste! SwitchCrypto Help Desk par swagat hai. Aap mujhse USDT UPI/Card live rates, BEP-20/TRC-20 network fees, payment process, ya 30-min Escrow protection ke baare me kuch bhi pooch sakte hain!`
      : `Hello! Welcome to SwitchCrypto Help Desk. Ask me anything about live USDT UPI/Card rates, BEP-20/TRC-20 network fees, how to pay, order status, or 30-min Escrow protection!`;
  }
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

  if (/\b(how|buy|sell|swap|kaise|start|payment|pay|karu|qr|utr)\b/i.test(msg)) {
    return hinglish
      ? `Order aur payment karne ke liye widget me Currency & Crypto chunein (jaise INR → USDT), network select karein (BEP-20 / TRC-20), payment method chunein, Google se sign in karein, wallet address daalein, dikhe QR/UPI (${
          ctx.settings.upiId || 'switchp2p@ptyes'
        }) ya Card/Bank par pay karein aur receipt + UTR upload kar dein!`
      : `Select your currency and crypto in the widget (e.g. INR → USDT), choose a network (BEP-20 / TRC-20), pick your payment method, sign in with Google, enter your wallet address, pay using the displayed QR/UPI or Card/Bank details, and upload your receipt!`;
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
        `Answer the customer's EXACT question directly and concisely (2-3 sentences), in the same language (English, Hindi, or Hinglish). ` +
        `If they greet ("Hi"/"Hello"), greet back warmly and invite them to pay or ask their question. If they ask "payment karu?" / "can I pay?", confirm YES and give the exact payment amount & method (UPI ID: ${
          ctx.settings.upiId || 'switchp2p@ptyes'
        } / QR in Step 1). ` +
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
