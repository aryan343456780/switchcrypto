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
  return /\b(kya|kuya|kyaa|kaise|kab|kitna|kitne|kitni|kyu|kyun|paisa|paise|bhej|bheju|bhejdu|diya|kar|karo|karu|karun|kardu|karna|sakte|sakta|sakti|chahiye|batao|bataiye|hua|milega|aayega|lagega|lagta|nahi|nhi|hai|ho|mera|mere|madad|bhai|sir|ji|haan|ha|pe|se|me|ko|ka|ki|ke|abhi|ruk|ruko|kaha|kahan|kidhar|koi|dekh|de|du|dun|dusre|doosre|dusra|alag|der|baad|bad|theek|thik|achha|shukriya)\b/i.test(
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

function wasRecentlySaid(
  candidate: string,
  priorReplies: string[]
): boolean {
  const norm = (s: string) =>
    s.toLowerCase().replace(/\s+/g, ' ').trim();
  const c = norm(candidate);
  return priorReplies.some((prev) => {
    const p = norm(prev);
    return p === c || (c.length > 35 && (p.includes(c.slice(0, 40)) || c.includes(p.slice(0, 40))));
  });
}

function pickUniqueReply(
  candidates: string[],
  priorReplies: string[],
  fallbackHuman: string
): string {
  for (const cand of candidates) {
    if (!wasRecentlySaid(cand, priorReplies)) {
      return cand;
    }
  }
  return !wasRecentlySaid(fallbackHuman, priorReplies)
    ? fallbackHuman
    : candidates[candidates.length - 1] || fallbackHuman;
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
  const priorReplies = (ctx.recentHistory || [])
    .filter((m) => m.role !== 'user' && m.role !== 'system')
    .map((m) => m.text);
  const isFirstReply = priorReplies.length === 0;

  // 1. Order-specific Seller / Escrow Desk intelligence
  if ((ctx.role === 'seller' || ctx.role === 'escrow') && ord) {
    const orderTag = ord.id ? `Order ${ord.id}` : 'your order';
    const payAmt = `${ord.fromAmount ?? ''} ${ord.fromCurrency ?? ''}`.trim();
    const recvAmt = `${ord.toAmount ?? ''} ${ord.toCurrency ?? ''}`.trim();
    const pair = `${payAmt} → ${recvAmt} (${ord.network || 'Network'})`;
    const payWhere = buildPaymentDestinationHint(ord, ctx.settings, hinglish);
    const introPrefix = isFirstReply ? `${orderTag} (${pair}): ` : '';

    // 1a. Warm greeting / "online ho?" (first turn shares brief order info; later turns talk like a human)
    if (ctx.role !== 'escrow' && isPureGreetingOrPresenceCheck(msg)) {
      if (ord.status === 'awaiting_payment' || ord.status === 'rejected') {
        return pickUniqueReply(
          hinglish
            ? [
                isFirstReply
                  ? `Namaste! Haan, Seller Desk online hai. Aapke ${orderTag} (${payAmt} → ${recvAmt}) ke liye aap ${payWhere}, aur payment hote hi screenshot + UTR upload kar dein.`
                  : `Haan ji, main yahin online hoon! Boliye kya help karun?`,
                `Bilkul online hoon bhai, bataiye kya sawal hai aapka?`,
              ]
            : [
                isFirstReply
                  ? `Hello! Yes, Seller Desk is online for ${orderTag} (${payAmt} → ${recvAmt}). Whenever you're ready, ${payWhere} and upload your receipt + UTR.`
                  : `Yes, I'm right here! How can I help you with your transfer?`,
                `I'm online — feel free to ask anything you need!`,
              ],
          priorReplies,
          hinglish
            ? `Haan ji, online hoon — bataiye kya puchna hai?`
            : `Yes, I'm right here — what would you like to check?`
        );
      }
      if (ord.status === 'verifying') {
        return pickUniqueReply(
          hinglish
            ? [
                isFirstReply
                  ? `Namaste! ${orderTag} (${payAmt}) ka payment proof mil chuka hai — abhi verification chal rahi hai, confirm hote hi ${recvAmt} release kar diya jayega.`
                  : `Haan ji online hoon, aapka payment proof abhi verification queue me check ho raha hai. Thoda wait karein, jaldi update milega.`,
              ]
            : [
                isFirstReply
                  ? `Hello! We have your payment proof for ${orderTag} (${payAmt}) and are verifying it now before sending ${recvAmt}.`
                  : `Hi! I'm here — your receipt is currently in verification and we'll release ${recvAmt} shortly.`,
              ],
          priorReplies,
          hinglish
            ? `Ji online hoon — verification process chal rahi hai.`
            : `I'm here — your verification is actively being processed.`
        );
      }
      if (ord.status === 'completed') {
        return hinglish
          ? `${isFirstReply ? `${orderTag} ` : ''}Haan ji! Aapka order complete ho chuka hai aur ${recvAmt} aapke wallet me bhej diya gaya hai.`
          : `Hello! Your order is completed and ${recvAmt} has already been sent to your wallet.`;
      }
    }

    // 1b. Escrow / Appeal / Dispute / Hold topics
    if (ctx.role === 'escrow' || ord.status === 'appealed' || detectEscrowTopic(msg)) {
      if (ord.status === 'completed') {
        return hinglish
          ? `${orderTag} pehle hi complete ho chuka hai aur ${recvAmt} aapke wallet me bhej diya gaya hai${
              ord.txHash ? ` (TxHash: ${ord.txHash})` : ''
            }.`
          : `${orderTag} is already completed and dispatched to your wallet${
              ord.txHash ? ` (TxHash: ${ord.txHash})` : ''
            }.`;
      }
      if (ord.status === 'appealed') {
        return pickUniqueReply(
          hinglish
            ? [
                `Aapka Escrow appeal active hai — Escrow Officer aapka payment slip${
                  ord.utrNumber ? ` (UTR: ${ord.utrNumber})` : ''
                } check kar rahe hain. Confirm hote hi ${recvAmt} release ho jayega.`,
                `Chinta mat kijiye, Escrow team bank statement se aapka UTR match kar rahi hai. Verification complete hote hi crypto transfer ho jayega.`,
              ]
            : [
                `Your appeal is under active Escrow review. Our Escrow Officer is checking your payment proof${
                  ord.utrNumber ? ` (Ref: ${ord.utrNumber})` : ''
                } and will release ${recvAmt} once verified.`,
                `Our Escrow team is auditing the bank settlement right now — you'll receive ${recvAmt} as soon as it clears.`,
              ],
          priorReplies,
          hinglish
            ? `Escrow review chal raha hai — verify hote hi turant release ho jayega.`
            : `Escrow review is in progress — we will release as soon as the settlement clears.`
        );
      }
      if (ord.status === 'verifying') {
        const anchor = ord.paidAtMs || ord.createdAtMs || Date.now();
        const remMins = Math.max(
          0,
          Math.ceil((anchor + VERIFY_WINDOW_MS - Date.now()) / 60000)
        );
        return hinglish
          ? `${introPrefix}Aapka payment SwitchCrypto Escrow Protection ke andar bilkul safe hai. Abhi verification chal rahi hai${
              remMins > 0
                ? ` — agar ${remMins} min me release na ho toh File Appeal button khud unlock ho jayega.`
                : ' — 30 min poore ho chuke hain, aap neeche File Appeal kar sakte hain.'
            }`
          : `${introPrefix}Your trade is protected by SwitchCrypto Escrow. Verification is underway${
              remMins > 0
                ? ` (${remMins}m left before File Appeal unlocks automatically).`
                : ' — 30 minutes have passed so you can click File Appeal below.'
            }`;
      }
      return hinglish
        ? `${introPrefix}SwitchCrypto Escrow aapke crypto ko lock karke rakhta hai jab tak exact ${payAmt} payment verify na ho jaye. Payment proof upload karte hi 30-min protection timer chalu ho jata hai.`
        : `${introPrefix}SwitchCrypto Escrow secures your crypto until your ${payAmt} payment is verified. Your 30-minute protection timer starts automatically once you submit proof.`;
    }

    // 1c. Split payment / Different or multiple accounts / UPI 1L limit questions (check BEFORE generic "payment"!)
    if (
      /\b(dusre|doosre|dusra|doosra|alag|multiple|split|ek\s*sath|another|other|2\s*account|two|friend|family|dost|kisi\s*aur|part|installment|aount|acount|limit|1\s*lakh|100k|exceed)\b/i.test(
        msg
      )
    ) {
      return pickUniqueReply(
        hinglish
          ? [
              `${introPrefix}Haan bilkul, agar aapke ek UPI app me limit aa rahi ho toh aap apne hi dusre bank/UPI account se ya 2 parts me split karke total exact ${payAmt} bhej sakte hain. Bas dhyan rakhein ki account aapka apna ho (unknown 3rd-party nahi), aur dono payment screenshots/UTRs Step 2 ya yahi chat me share kar dein.`,
              `Ji haan, apne hi kisi dusre account se ya alag-alag 2 transfers me total ${payAmt} complete kar sakte hain — bas dono receipts chat me upload kar dijiyega taaki verify karna easy rahe.`,
            ]
          : [
              `${introPrefix}Yes, that's fine! If a single app hits a transaction limit, you can pay from another bank/UPI account of your own or split into two transfers totaling exact ${payAmt}. Just make sure it's from your own account (not an unrelated third party) and upload both receipts/UTRs.`,
              `Sure, splitting across two of your own accounts is completely okay as long as the combined amount is ${payAmt} and you share both payment screenshots & UTR IDs here.`,
            ],
        priorReplies,
        hinglish
          ? `Haan, apne hi dusre account se split karke pay kar sakte hain — bas total exact ${payAmt} hona chahiye aur dono screenshots send karein.`
          : `Yes, you can pay from another personal account or split it, just ensure the total equals ${payAmt} and attach all receipts.`
      );
    }

    // 1d. Timing / Speed / Verification duration ("payment ke bad kitna time lagega", "kab milega")
    if (
      /\b(time|der|deri|kitna\s*time|kitni\s*der|kab\s*tak|kab|long|fast|jaldi|delay|late|after\s*pay\w*|payment\s*ke\s*ba+d|release|status)\b/i.test(
        msg
      )
    ) {
      if (ord.status === 'verifying') {
        const anchor = ord.paidAtMs || ord.createdAtMs || Date.now();
        const remMins = Math.max(
          0,
          Math.ceil((anchor + VERIFY_WINDOW_MS - Date.now()) / 60000)
        );
        return pickUniqueReply(
          hinglish
            ? [
                `${introPrefix}Usually payment proof dene ke 5 se 10 minute ke andar bank verification poori hokar ${recvAmt} aapke wallet me aa jata hai. Safe side par max 30 min ka timer hota hai (${remMins} min baaki hain).`,
                `Abhi check chal raha hai — UTR match hote hi kuch hi minutes me aapke ${ord.network || ''} wallet par ${recvAmt} release kar diya jayega.`,
              ]
            : [
                `${introPrefix}Verification typically finishes within 5–10 minutes after proof upload, and ${recvAmt} is sent right away (${remMins}m left on the 30-min protection window).`,
                `We're checking your proof right now — as soon as bank settlement is matched, ${recvAmt} will be dispatched in minutes.`,
              ],
          priorReplies,
          hinglish
            ? `Verification complete hone me usually 5–10 min lagte hain — thoda wait karein, jaldi release hoga.`
            : `It usually clears within 5–10 minutes — thank you for your patience.`
        );
      }
      return pickUniqueReply(
        hinglish
          ? [
              `${introPrefix}Payment karke screenshot aur UTR upload karne ke baad usually 5 se 10 minute ke andar verify hokar ${recvAmt} (${ord.network || 'wallet'}) me aa jata hai! Safe side ke liye 30-min protection timer bhi milta hai.`,
              `Normal cases me receipt + UTR upload hone ke 5–10 min baad hi crypto wallet me transfer ho jata hai.`,
            ]
          : [
              `${introPrefix}Right after you pay and upload your screenshot + UTR, verification normally takes 5–10 minutes and ${recvAmt} lands straight in your ${ord.network || ''} wallet (backed by a 30-minute escrow window).`,
              `Usually it takes just 5–10 minutes once the payment screenshot and UTR are submitted.`,
            ],
        priorReplies,
        hinglish
          ? `Payment + UTR upload karne ke baad 5–10 minute me verify hokar USDT aa jata hai.`
          : `Normally 5–10 minutes after submitting the payment proof and UTR.`
      );
    }

    // 1e. Fees / Rate / Tax questions
    if (/\b(fee|fees|charge|charges|gst|tds|tax|rate|kitna\s*usdt|kam|zyada)\b/i.test(msg)) {
      return pickUniqueReply(
        hinglish
          ? [
              `${introPrefix}SwitchCrypto par 0% service charge hai — aapko ${payAmt} ke badle poora exact ${recvAmt} (${ord.network || ''}) milega, koi hidden cut nahi hoga.`,
              `Koi extra charge nahi lagega bhai, network fee already calculation me adjusted hai aur exact ${recvAmt} aapke wallet me aayega.`,
            ]
          : [
              `${introPrefix}There is 0% platform service fee! You will receive the exact ${recvAmt} (${ord.network || ''}) quoted with no extra deductions.`,
              `No hidden charges — everything is already factored in, so you get the full ${recvAmt}.`,
            ],
        priorReplies,
        hinglish
          ? `0% service fee hai, aapko poora ${recvAmt} milega.`
          : `Zero service fee — you receive the exact ${recvAmt} quoted.`
      );
    }

    // 1f. Wallet / Address / Network check
    if (/\b(wallet|address|bep20|trc20|erc20|sol|network|galat\s*address|change\s*address)\b/i.test(msg)) {
      return hinglish
        ? `${introPrefix}Aapka ${ord.network || ''} receiving wallet ${
            ord.walletAddress ? `(${ord.walletAddress.slice(0, 8)}...${ord.walletAddress.slice(-6)})` : ''
          } order me save hai. Verification ke baad ${recvAmt} isi address par bheja jayega. Agar address galat daal diya hai toh neeche "Cancel Transaction" karke naya order bana lein.`
        : `${introPrefix}Your ${ord.network || ''} receiving wallet${
            ord.walletAddress ? ` (${ord.walletAddress.slice(0, 8)}...${ord.walletAddress.slice(-6)})` : ''
          } is locked to this order. If you entered the wrong address, please click "Cancel Transaction" and create a fresh order.`;
    }

    // 1g. UTR / Screenshot / Upload / Payment failed issue
    if (
      /\b(utr|reference|ref\s*no|slip|screenshot|upload|photo|image|fail|failed|error|nahi\s*ho\s*raha|nhi\s*ho\s*raha|problem|issue|gpay|phonepe|paytm)\b/i.test(
        msg
      )
    ) {
      if (/\b(fail|failed|error|nahi\s*ho\s*raha|nhi\s*ho\s*raha|problem|issue)\b/i.test(msg)) {
        return pickUniqueReply(
          hinglish
            ? [
                `${introPrefix}Agar UPI app se payment fail ho raha hai (ya bank limit aa rahi hai), toh aap UPI ID ${
                  ctx.settings?.upiId || 'switchp2p@ptyes'
                } copy karke kisi dusre UPI app (GPay / PhonePe / Paytm / BHIM) se try karein, ya 2 parts me split karke bhej sakte hain.`,
                `Kabhi-kabhi QR scan par high amount block hota hai — UPI ID direct type karke pay karein ya 2 chhote transfers me try karein.`,
              ]
            : [
                `${introPrefix}If your UPI app declines the transfer or hits a limit, try copying UPI ID ${
                  ctx.settings?.upiId || 'switchp2p@ptyes'
                } directly into another UPI app, or split into two smaller transfers.`,
                `High-amount QR scans occasionally get flagged by banks — sending via UPI ID manually or in two parts usually goes right through.`,
              ],
          priorReplies,
          hinglish
            ? `Aap UPI ID manually copy karke pay try karein ya dusre UPI app se split transfer kar sakte hain.`
            : `Try sending manually to the UPI ID or splitting across two transfers.`
        );
      }
      if (ord.status === 'awaiting_payment' || ord.status === 'rejected') {
        return pickUniqueReply(
          hinglish
            ? [
                `${introPrefix}Payment app ke transaction history me 12-digit UTR / UPI Ref No mil jayega. Screenshot select karke Step 2 me UTR daalein aur "Submit Payment Proof" daba dein (ya aap chat me image icon se bhi slip bhej sakte hain).`,
                `Bas Step 2 box me screenshot attach karke UTR number likh dein aur submit par click karein — agar UTR na dikhe toh chat ke image button se screenshot bhej dein.`,
              ]
            : [
                `${introPrefix}You'll find the 12-digit UTR / Ref ID in your payment app's transaction receipt. Attach the screenshot & UTR in Step 2 (or upload it directly via the image icon in this chat).`,
              ],
          priorReplies,
          hinglish
            ? `Step 2 me screenshot + UTR attach karke submit button dabayein.`
            : `Attach the screenshot & UTR in Step 2 and click Submit.`
        );
      }
    }

    // 1h. Trust / Safety concern
    if (/\b(trust|real|fake|safe|guarantee|bharosa|pakka|sure|confirm)\b/i.test(msg)) {
      return hinglish
        ? `${introPrefix}Bilkul nishchint rahiye — SwitchCrypto par har trade 30-min Escrow protection ke sath chalta hai aur jab tak verify na ho crypto lock rehta hai. Proof upload karne ke turant baad verification shuru ho jati hai.`
        : `${introPrefix}Rest assured — every SwitchCrypto order is backed by 30-minute Escrow protection and verified against your UTR proof before dispatch.`;
    }

    // 1i. Buyer asks us to wait while they pay
    if (
      /\b(wait|ruk|ruko|minute|mins|sec|sending|doing|kr\s*rha|kar\s*raha|kar\s*rhi|time\s*do|bhej\s*raha)\b/i.test(
        msg
      ) &&
      (ord.status === 'awaiting_payment' || ord.status === 'rejected')
    ) {
      return pickUniqueReply(
        hinglish
          ? [
              `Bilkul, koi jaldi nahi hai! Aap aaram se pay karke screenshot aur UTR upload kar dein — main yahin online hoon.`,
              `Ji theek hai, aaram se kar lijiye.`,
            ]
          : [
              `No rush at all! Take your time and upload your receipt whenever you're done — I'm right here.`,
              `Sounds good, take your time!`,
            ],
        priorReplies,
        hinglish ? `Ji, aaram se payment complete kar lijiye.` : `Sure thing, take your time.`
      );
    }

    // 1j. Cancel
    if (/\b(cancel|stop|mistake|galat|wapas)\b/i.test(msg)) {
      return hinglish
        ? `Agar aap order rokna chahte hain toh left side me neeche "Cancel Transaction" button par click karke reason ke saath cancel kar sakte hain.`
        : `You can cancel this order anytime before completion using the "Cancel Transaction" button on the left panel.`;
    }

    // 1k. Short acknowledgements / thanks / ok ("ok", "thanks", "theek hai")
    if (
      /^(ok+|okay|okk|k+|thk|theek|thik|thanks|thank\s*you|tq|ty|shukriya|dhanyavaad|accha|achha|acha|hmm+|hn+|ha+|haan+|ji|yes|yep|sure|samajh\s*gaya|got\s*it|cool|nice|great)[!?. ]*(bhai|sir|bro)?[!?. ]*$/i.test(
        msg
      )
    ) {
      return pickUniqueReply(
        hinglish
          ? [
              `Ji bilkul! Kuch aur puchna ho toh bataiye, warna process complete hone par mujhe yahin update kar dijiyega.`,
              `Welcome bhai! Main yahin online hoon agar kuch aur help chahiye.`,
            ]
          : [
              `You're welcome! Let me know right here if you need anything else.`,
              `Sounds good — I'm right here whenever you're ready!`,
            ],
        priorReplies,
        hinglish ? `Ji bilkul, main yahin hoon.` : `Happy to help!`
      );
    }

    // 1l. Generic "payment karu?" / "where to pay" / "already paid" (checked AFTER specific questions)
    if (
      /\b(payment|pay|paying|paid|bhej|bheju|bhejdu|karu|karun|kardu|du|dun|qr|upi|bank|card|account|kaha|kahan|kidhar|done)\b/i.test(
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
          return pickUniqueReply(
            hinglish
              ? [
                  `Badhiya! Ab bas Step 2 me apna payment screenshot upload karke 12-digit UTR number daal dein aur "I Have Paid — Submit Payment Proof" par click karein — turant verification shuru ho jayegi.`,
                  `Screenshot aur UTR submit hote hi main check karke ${recvAmt} release process karwa dunga.`,
                ]
              : [
                  `Awesome! Please upload your payment screenshot and UTR/Ref ID in Step 2 and click "I Have Paid — Submit Payment Proof" so verification starts immediately.`,
                  `Once the screenshot and UTR are submitted, we'll verify and dispatch ${recvAmt} right away.`,
                ],
            priorReplies,
            hinglish
              ? `Step 2 me screenshot + UTR submit kar dein taaki verification shuru ho.`
              : `Please submit your screenshot & UTR in Step 2 to begin verification.`
          );
        }
        return pickUniqueReply(
          hinglish
            ? [
                isFirstReply
                  ? `Haan bilkul! Aapke ${orderTag} ke liye aap abhi ${payAmt} pay kar sakte hain — ${payWhere}. Payment karte hi Step 2 me screenshot aur UTR upload kar dein, verify hote hi ${recvAmt} bhej diya jayega.`
                  : `Ji bilkul, aap ${payWhere}, aur payment ke baad receipt + UTR Step 2 me daal dijiyega.`,
                `Haan bhai, details upar Step 1 me active hain — transfer karke screenshot upload kar dein.`,
              ]
            : [
                isFirstReply
                  ? `Yes, please go ahead and pay ${payAmt} for ${orderTag} — ${payWhere}. Right after paying, upload your receipt screenshot and UTR/Ref ID in Step 2 to receive ${recvAmt}.`
                  : `Yes, go right ahead and ${payWhere}, then upload your receipt + UTR in Step 2.`,
                `The payment details in Step 1 are active — complete the transfer and submit your screenshot when ready.`,
              ],
          priorReplies,
          hinglish
            ? `Haan ji, Step 1 details par pay karke screenshot + UTR submit kar dein.`
            : `Yes, go ahead with the Step 1 payment details and upload your receipt.`
        );
      }

      return pickUniqueReply(
        hinglish
          ? [
              `Aapka payment proof pehle hi mil chuka hai${
                ord.utrNumber ? ` (UTR: ${ord.utrNumber})` : ''
              }. Verify hote hi ${recvAmt} aapke wallet me bhej diya jayega.`,
              `Receipt queue me hai — settle hote hi turant release hoga.`,
            ]
          : [
              `We already have your payment proof${
                ord.utrNumber ? ` (Ref: ${ord.utrNumber})` : ''
              }. As soon as settlement confirms, ${recvAmt} goes to your wallet.`,
              `Your receipt is in verification — dispatch will follow shortly.`,
            ],
        priorReplies,
        hinglish ? `Verification chal rahi hai, thoda wait karein.` : `Verification is underway.`
      );
    }

    // 1m. Natural human fallback when a free-form message doesn't match fixed keywords
    return pickUniqueReply(
      hinglish
        ? [
            isFirstReply
              ? `Namaste! ${orderTag} (${pair}) active hai. Aap payment ke liye ${payWhere} ya apna sawal clear batayein — main turant help karta hoon.`
              : `Ji samajh gaya — thoda clear batayein aapka exact sawal kya hai (jaise dusre account se pay, UPI limit, timing, ya receipt upload)? Main turant confirm kar deta hoon.`,
            `Aap apna sawal thoda detail me likhein, main yahin live check karke answer deta hoon.`,
          ]
        : [
            isFirstReply
              ? `Hello! ${orderTag} (${pair}) is active. To complete payment, ${payWhere}, or let me know your exact question!`
              : `Got it — could you clarify what you'd like to check (e.g. another account/limit, timing after payment, or receipt upload) so I can give you an exact answer?`,
            `Let me know a bit more detail and I'll confirm right away.`,
          ],
      priorReplies,
      hinglish
        ? `Main online hoon — bataiye kis cheez me help karun?`
        : `I'm here — how can I assist with your order?`
    );
  }

  // 2. Help Desk general AI intents (greeting first, then specific topics + anti-repeat)
  if (isPureGreetingOrPresenceCheck(msg)) {
    return pickUniqueReply(
      hinglish
        ? [
            isFirstReply
              ? `Namaste! SwitchCrypto Help Desk par swagat hai. Aap USDT UPI/Card rates, BEP-20/TRC-20 network fees, split/other account payment, ya 30-min Escrow protection ke baare me kuch bhi pooch sakte hain!`
              : `Haan ji, main yahin hoon! Boliye kaise madad karun?`,
          ]
        : [
            isFirstReply
              ? `Hello! Welcome to SwitchCrypto Help Desk. Ask me anything about live USDT UPI/Card rates, BEP-20/TRC-20 fees, payment options, or 30-min Escrow protection!`
              : `Yes, I'm right here! What would you like to check?`,
          ],
      priorReplies,
      hinglish ? `Ji online hoon, bataiye kya puchna hai?` : `I'm here — how can I help?`
    );
  }

  if (
    /^(ok+|okay|okk|k+|thk|theek|thik|thanks|thank\s*you|tq|ty|shukriya|dhanyavaad|accha|achha|acha|hmm+|hn+|ha+|haan+|ji|yes|yep|sure|samajh\s*gaya|got\s*it|cool|nice|great)[!?. ]*(bhai|sir|bro)?[!?. ]*$/i.test(
      msg
    )
  ) {
    return pickUniqueReply(
      hinglish
        ? [
            `Ji bilkul! Kuch aur puchna ho toh yahin pooch lijiye.`,
            `Welcome! Main yahin online hoon agar kuch aur help chahiye.`,
          ]
        : [
            `You're welcome! Let me know anytime if you need anything else.`,
            `Glad to help — I'm right here if more questions come up.`,
          ],
      priorReplies,
      hinglish ? `Ji bilkul!` : `Happy to help!`
    );
  }

  if (
    /\b(dusre|doosre|dusra|doosra|alag|multiple|split|ek\s*sath|another|other|2\s*account|aount|acount|limit|1\s*lakh)\b/i.test(
      msg
    )
  ) {
    return hinglish
      ? `Haan, aap apne hi kisi dusre UPI/bank account se ya 2 parts me split karke exact order amount transfer kar sakte hain (third-party account avoid karein) aur sabhi screenshots + UTRs upload kar dein.`
      : `Yes, you can pay from another personal bank/UPI account or split into two transfers matching the exact order total — just upload all payment screenshots & UTR IDs.`;
  }

  if (
    /\b(time|der|deri|kitna\s*time|kitni\s*der|kab\s*tak|long|fast|jaldi|payment\s*ke\s*ba+d|after\s*pay\w*)\b/i.test(
      msg
    )
  ) {
    return hinglish
      ? `Payment slip aur UTR upload hone ke baad verification usually 5–10 minutes me poori ho jati hai aur crypto wallet me bhej diya jata hai.`
      : `Verification usually takes 5–10 minutes after submitting your payment proof and UTR, followed by instant dispatch.`;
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
  return pickUniqueReply(
    hinglish
      ? [
          isFirstReply
            ? `Dhanyavaad${refTag}! Aapka message hamari Support Team ko pahunch gaya hai. Aap UPI/Card rates, BEP-20/TRC-20 fees, split payment, timing ya Escrow appeal ke baare me pooch sakte hain.`
            : `Ji, aapka message mil gaya hai — please apna exact sawal thoda clear likhein taaki main turant sahi jawab de sakun.`,
        ]
      : [
          isFirstReply
            ? `Thank you for contacting SwitchCrypto Support${refTag}! Our team has received your message and will reply right here shortly. Meanwhile, feel free to ask about USDT rates, fees, timing, or Escrow.`
            : `Got it — could you clarify your exact question so I can answer directly right away?`,
        ],
    priorReplies,
    hinglish
      ? `Ji bataiye, kya sawal hai aapka?`
      : `Could you share a little more detail on what you need?`
  );
}

export async function generateAiDeskReply(
  ctx: AiReplyContext
): Promise<string> {
  const webhook = ctx.settings.aiWebhookUrl?.trim();
  if (webhook) {
    try {
      const systemContext =
        `You are a friendly human P2P ${
          ctx.role === 'escrow'
            ? 'Escrow Resolution Officer'
            : ctx.role === 'seller'
            ? 'Seller Verification Desk Agent'
            : 'Customer Support Specialist'
        } at SwitchCrypto. ` +
        `Answer the customer's EXACT question directly in 1-2 short natural human sentences in their language (English, Hindi, or Hinglish). ` +
        `Only share full order/UPI details (${
          ctx.settings.upiId || 'switchp2p@ptyes'
        }) on the FIRST reply; if previous replies already exist in history, DO NOT repeat order details or earlier templates — continue naturally like a human chat! ` +
        `NEVER say "Admin" or mention Telegram. NEVER promise crypto release without verified UTR settlement. ` +
        `Facts: 0% service fee; BEP-20 $0.05, TRC-20 $1.00, SOL $0.01, ERC-20 $2.50; splitting across user's own accounts is allowed if total matches; verification takes ~5-10 mins (30-min timer unlocks File Appeal).`;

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
    "\\nRecent Chat History: " + JSON.stringify(body.history || []) +
    "\\nLatest Customer Message: " + (body.message || "");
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
