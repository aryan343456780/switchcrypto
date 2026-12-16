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

function isAcknowledgement(msg: string): boolean {
  const cleaned = msg.trim().toLowerCase();
  if (!cleaned) return false;
  return /^(?:[\s,!?.]*(?:ok+|okay|okk|k+|thk|theek|thik|hai|thanks|thank\s*you|tq|ty|shukriya|dhanyavaad|accha|achha|acha|hmm+|hn+|ha+|haan+|ji|yes|yep|sure|samajh\s*gaya|got\s*it|cool|nice|great|bhai|sir|bro))+[!?. ]*$/i.test(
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

    // 1a. Warm greeting / "online ho?" (human short greeting — only answers the greeting, no promo)
    if (ctx.role !== 'escrow' && isPureGreetingOrPresenceCheck(msg)) {
      if (ord.status === 'awaiting_payment' || ord.status === 'rejected') {
        return pickUniqueReply(
          hinglish
            ? [
                isFirstReply
                  ? `Haan ji, online hoon (${orderTag}: ${payAmt} → ${recvAmt}). Boliye kya help chahiye?`
                  : `Haan ji, boliye?`,
                `Ji online hoon, bataiye?`,
              ]
            : [
                isFirstReply
                  ? `Hi! I'm online (${orderTag}: ${payAmt} → ${recvAmt}). How can I help?`
                  : `Yes, I'm here. Go ahead!`,
                `Online now — what can I help with?`,
              ],
          priorReplies,
          hinglish ? `Haan ji, boliye?` : `Yes, how can I help?`
        );
      }
      if (ord.status === 'verifying') {
        return pickUniqueReply(
          hinglish
            ? [
                isFirstReply
                  ? `Haan ji, ${orderTag} ka payment proof check ho raha hai.`
                  : `Haan ji, boliye?`,
              ]
            : [
                isFirstReply
                  ? `Hi! Checking your payment proof for ${orderTag} now.`
                  : `Yes, I'm here. Go ahead!`,
              ],
          priorReplies,
          hinglish ? `Haan ji, boliye?` : `Yes, I'm here.`
        );
      }
      if (ord.status === 'completed') {
        return hinglish
          ? `${isFirstReply ? `${orderTag}: ` : ''}Haan ji, aapka ${recvAmt} already bhej diya gaya hai.`
          : `Hi! Your ${recvAmt} has already been dispatched.`;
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
              `${introPrefix}Haan, aap apne dusre account se ya 2 parts me split karke pay kar sakte hain — bas total exact ${payAmt} bhej kar dono screenshots + UTR upload kar dein.`,
              `Ji haan, apne hi dusre account se pay kar sakte hain, bas dono receipts upload kar dijiyega.`,
            ]
          : [
              `${introPrefix}Yes, you can pay from another personal account or split into two transfers totaling exact ${payAmt} — just upload both screenshots & UTR IDs.`,
              `Yes, splitting across your own accounts is fine as long as the total matches ${payAmt} and you attach all receipts.`,
            ],
        priorReplies,
        hinglish
          ? `Haan, apne dusre account se pay kar sakte hain — total ${payAmt} bhej kar screenshot upload kar dein.`
          : `Yes, another personal account is fine — send ${payAmt} total and upload the receipts.`
      );
    }

    // 1d. Timing / Speed / Verification duration ("payment ke bad kitna time lagega", "kab milega")
    if (
      /\b(time|der|deri|kitna\s*time|kitni\s*der|kab\s*tak|kab|long|fast|jaldi|delay|late|after\s*pay\w*|payment\s*ke\s*ba+d|release|status)\b/i.test(
        msg
      )
    ) {
      if (ord.status === 'verifying') {
        return pickUniqueReply(
          hinglish
            ? [
                `${introPrefix}Proof upload hone ke baad verify hone me 5 se 10 minute lagte hain.`,
                `Abhi check chal raha hai — 5–10 min me ${recvAmt} release ho jayega.`,
              ]
            : [
                `${introPrefix}Verification takes about 5–10 minutes after proof upload.`,
                `Checking your proof now — usually releases within 5–10 minutes.`,
              ],
          priorReplies,
          hinglish
            ? `Usually 5–10 minute lagte hain verify hone me.`
            : `Normally 5–10 minutes to verify.`
        );
      }
      return pickUniqueReply(
        hinglish
          ? [
              `${introPrefix}Payment aur UTR upload karne ke 5 se 10 minute me USDT aa jayega.`,
              `Usually 5–10 minute lagte hain verification me.`,
            ]
          : [
              `${introPrefix}Usually 5–10 minutes after you upload the payment screenshot and UTR.`,
              `About 5–10 minutes once the receipt is submitted.`,
            ],
        priorReplies,
        hinglish ? `5–10 minute lagte hain bhai.` : `Usually 5–10 minutes.`
      );
    }

    // 1e. Fees / Rate / Tax questions
    if (/\b(fee|fees|charge|charges|gst|tds|tax|rate|kitna\s*usdt|kam|zyada)\b/i.test(msg)) {
      return pickUniqueReply(
        hinglish
          ? [
              `${introPrefix}Service charge 0% hai — ${payAmt} par aapko exact ${recvAmt} milega.`,
              `Koi extra cut nahi hai, poora ${recvAmt} aayega.`,
            ]
          : [
              `${introPrefix}Service fee is 0% — you will get exact ${recvAmt}.`,
              `No extra charges, you receive the full ${recvAmt}.`,
            ],
        priorReplies,
        hinglish ? `0% service fee hai, poora ${recvAmt} milega.` : `0% service fee — full ${recvAmt}.`
      );
    }

    // 1f. Wallet / Address / Network check
    if (/\b(wallet|address|bep20|trc20|erc20|sol|network|galat\s*address|change\s*address)\b/i.test(msg)) {
      return hinglish
        ? `${introPrefix}Aapka ${ord.network || ''} wallet (${
            ord.walletAddress ? `${ord.walletAddress.slice(0, 8)}...${ord.walletAddress.slice(-6)}` : ''
          }) saved hai. Galat ho toh order cancel karke naya bana lein.`
        : `${introPrefix}Your ${ord.network || ''} wallet (${
            ord.walletAddress ? `${ord.walletAddress.slice(0, 8)}...${ord.walletAddress.slice(-6)}` : ''
          }) is saved. Cancel and re-order if you need to change it.`;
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
                `${introPrefix}UPI ID ${
                  ctx.settings?.upiId || 'switchp2p@ptyes'
                } copy karke kisi dusre UPI app se try karein, ya 2 parts me bhej dein.`,
                `Dusre UPI app se try karein ya 2 chhote transfers me pay kar dein.`,
              ]
            : [
                `${introPrefix}Try copying UPI ID ${
                  ctx.settings?.upiId || 'switchp2p@ptyes'
                } into another UPI app, or split into two smaller transfers.`,
                `Another UPI app or splitting into two smaller amounts usually works.`,
              ],
          priorReplies,
          hinglish ? `Dusre UPI app ya split transfer try karein.` : `Try another UPI app or two smaller transfers.`
        );
      }
      if (ord.status === 'awaiting_payment' || ord.status === 'rejected') {
        return pickUniqueReply(
          hinglish
            ? [
                `${introPrefix}Step 2 me screenshot select karein, 12-digit UTR daalein aur submit button dabayein.`,
                `Yahi chat ke image icon se bhi screenshot bhej sakte hain.`,
              ]
            : [
                `${introPrefix}Attach your screenshot & 12-digit UTR in Step 2 and click Submit.`,
              ],
          priorReplies,
          hinglish ? `Step 2 me screenshot aur UTR submit kar dein.` : `Submit screenshot & UTR in Step 2.`
        );
      }
    }

    // 1h. Trust / Safety concern
    if (/\b(trust|real|fake|safe|guarantee|bharosa|pakka|sure|confirm)\b/i.test(msg)) {
      return hinglish
        ? `${introPrefix}Order Escrow me safe hai — UTR verify hote hi crypto release ho jata hai.`
        : `${introPrefix}Your order is Escrow-protected and dispatches right after UTR verification.`;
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
          ? [`Theek hai, aaram se kar lo.`, `Ji, koi jaldi nahi hai.`]
          : [`Sure, take your time.`, `No problem, go ahead.`],
        priorReplies,
        hinglish ? `Ji, kar lijiye.` : `Take your time.`
      );
    }

    // 1j. Cancel
    if (/\b(cancel|stop|mistake|galat|wapas)\b/i.test(msg)) {
      return hinglish
        ? `Left side neeche "Cancel Transaction" button se cancel kar sakte hain.`
        : `You can use the "Cancel Transaction" button on the left panel.`;
    }

    // 1k. Short acknowledgements / thanks / ok ("ok", "ok thanks", "theek hai")
    if (isAcknowledgement(msg)) {
      return pickUniqueReply(
        hinglish
          ? [`Ji theek hai.`, `Welcome!`]
          : [`You're welcome!`, `Got it!`],
        priorReplies,
        hinglish ? `Ji.` : `Welcome!`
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
                  `Theek hai, ab Step 2 me screenshot aur UTR submit kar dein.`,
                  `Screenshot aur UTR upload karke submit dabayein taaki check kar sakun.`,
                ]
              : [
                  `Great, please upload your screenshot & UTR in Step 2 now.`,
                  `Submit the screenshot and UTR in Step 2 so I can verify it.`,
                ],
            priorReplies,
            hinglish ? `Screenshot + UTR submit kar dein Step 2 me.` : `Please submit your screenshot & UTR in Step 2.`
          );
        }
        return pickUniqueReply(
          hinglish
            ? [
                isFirstReply
                  ? `${introPrefix}Haan, ${payAmt} ke liye ${payWhere}, aur screenshot + UTR upload kar dein.`
                  : `Haan kar dijiye — ${payWhere}, phir screenshot upload kar dein.`,
                `Ji, Step 1 details par pay karke screenshot daal dein.`,
              ]
            : [
                isFirstReply
                  ? `${introPrefix}Yes, pay ${payAmt} — ${payWhere}, then upload your screenshot & UTR.`
                  : `Yes, go ahead and ${payWhere}, then upload your receipt.`,
                `Details are in Step 1 — upload your screenshot once paid.`,
              ],
          priorReplies,
          hinglish ? `Haan, pay karke screenshot upload kar dein.` : `Yes, go ahead and upload the receipt after paying.`
        );
      }

      return pickUniqueReply(
        hinglish
          ? [`Proof mil gaya hai, check kar rahe hain.`, `Verification chal rahi hai, thoda wait karein.`]
          : [`Proof received, verifying now.`, `Verification is in progress.`],
        priorReplies,
        hinglish ? `Check kar rahe hain.` : `Checking now.`
      );
    }

    // 1m. Natural human fallback when a free-form message doesn't match fixed keywords
    return pickUniqueReply(
      hinglish
        ? [
            isFirstReply
              ? `${orderTag} (${pair}) active hai — bataiye kya puchna hai?`
              : `Thoda clear likhein kya puchna chahte hain?`,
            `Samjha nahi bhai, exact kya puchna hai?`,
          ]
        : [
            isFirstReply
              ? `${orderTag} (${pair}) is open — what would you like to know?`
              : `Could you clarify what you'd like to check?`,
            `Not sure I caught that — what specific detail do you need?`,
          ],
      priorReplies,
      hinglish ? `Boliye kya help chahiye?` : `How can I help?`
    );
  }

  // 2. Help Desk general AI intents (greeting first, then specific topics + only answer what's asked)
  if (isPureGreetingOrPresenceCheck(msg)) {
    return pickUniqueReply(
      hinglish
        ? [
            `Namaste! Boliye kya madad karun?`,
            `Haan ji, boliye?`,
          ]
        : [
            `Hi! How can I help you?`,
            `Hello! What can I help with?`,
          ],
      priorReplies,
      hinglish ? `Haan ji, boliye?` : `Hi! How can I help?`
    );
  }

  if (isAcknowledgement(msg)) {
    return pickUniqueReply(
      hinglish ? [`Ji theek hai.`, `Welcome!`] : [`You're welcome!`, `Got it!`],
      priorReplies,
      hinglish ? `Ji!` : `Welcome!`
    );
  }

  if (
    /\b(dusre|doosre|dusra|doosra|alag|multiple|split|ek\s*sath|another|other|2\s*account|aount|acount|limit|1\s*lakh)\b/i.test(
      msg
    )
  ) {
    return hinglish
      ? `Haan, aap apne dusre account se ya split karke exact amount pay kar sakte hain — bas sabhi screenshots aur UTR upload kar dein.`
      : `Yes, you can pay from another personal account or split across transfers — just upload all screenshots and UTRs.`;
  }

  if (
    /\b(time|der|deri|kitna\s*time|kitni\s*der|kab\s*tak|long|fast|jaldi|payment\s*ke\s*ba+d|after\s*pay\w*)\b/i.test(
      msg
    )
  ) {
    return hinglish
      ? `Payment slip aur UTR upload karne ke 5 se 10 minute me verify hokar crypto aa jata hai.`
      : `Usually 5–10 minutes after submitting your payment proof and UTR.`;
  }

  if (/\b(fee|fees|charge|bep|bep20|trc|trc20|erc|erc20|sol|network|gas)\b/i.test(msg)) {
    return hinglish
      ? `Service fee 0% hai. Sirf network fee lagti hai: BEP-20 $0.05, SOL $0.01, TRC-20 $1.00, ERC-20 $2.50.`
      : `Service fee is 0%. Network fees: BEP-20 $0.05, SOL $0.01, TRC-20 $1.00, ERC-20 $2.50.`;
  }

  if (/\b(rate|price|kitna|kitne|cost|usdt|inr|card|upi)\b/i.test(msg)) {
    const tiers = ctx.settings.usdtTiers;
    const lowRate = tiers?.tier1kTo10k ?? 105.65;
    const highRate = tiers?.tierAbove200k ?? 95.05;
    return hinglish
      ? `UPI rate ₹${lowRate}/USDT (₹1k–₹10k) se ₹${highRate}/USDT (₹2L+) hai, aur Card par 1% kam.`
      : `UPI rates range from ₹${lowRate}/USDT (₹1k–₹10k) to ₹${highRate}/USDT (₹2L+), and 1% lower on Card.`;
  }

  if (/\b(cancel|stop|refund)\b/i.test(msg)) {
    return hinglish
      ? `Order complete hone se pehle kabhi bhi "Cancel Transaction" button se cancel kar sakte hain.`
      : `You can cancel anytime before completion using "Cancel Transaction" inside your order.`;
  }

  if (/\b(appeal|timer|30|escrow|safe|trust|verify)\b/i.test(msg)) {
    return hinglish
      ? `Proof upload ke 30 minute baad agar release na ho toh "File Appeal" unlock ho jata hai.`
      : `If not released within 30 minutes of proof upload, "File Appeal" unlocks automatically.`;
  }

  if (/\b(login|sign|google|account|email)\b/i.test(msg)) {
    return hinglish
      ? `Sirf verified "Continue with Google" login se order hota hai.`
      : `Sign in with "Continue with Google" to place an order.`;
  }

  if (/\b(how|buy|sell|swap|kaise|start|payment|pay|karu|qr|utr)\b/i.test(msg)) {
    return hinglish
      ? `Amount & network chunein, Google se login karein, wallet address daalein, dikhe UPI (${
          ctx.settings.upiId || 'switchp2p@ptyes'
        }) ya Card/Bank par pay karke receipt upload kar dein.`
      : `Select amount & network, sign in with Google, enter your wallet address, pay using the shown QR/UPI or Card/Bank, and upload your receipt.`;
  }

  return pickUniqueReply(
    hinglish
      ? [
          isFirstReply
            ? `Message mil gaya hai — apna exact sawal bataiye kya madad karun?`
            : `Thoda clear likhein kya puchna hai?`,
        ]
      : [
          isFirstReply
            ? `Received your message — what specific question can I help with?`
            : `Could you clarify your exact question?`,
        ],
    priorReplies,
    hinglish ? `Boliye kya sawal hai?` : `How can I help?`
  );
}

export async function generateAiDeskReply(
  ctx: AiReplyContext
): Promise<string> {
  const webhook = ctx.settings.aiWebhookUrl?.trim();
  if (webhook) {
    try {
      const systemContext =
        `You are a human P2P ${
          ctx.role === 'escrow'
            ? 'Escrow Officer'
            : ctx.role === 'seller'
            ? 'Seller Desk Agent'
            : 'Support Agent'
        } at SwitchCrypto. ` +
        `Answer ONLY what the user specifically asked in 1 short sentence (max 18 words) in their exact language (English, Hindi, or Hinglish). ` +
        `NEVER add unrequested promotions, extra fees, or 30-min escrow lectures unless asked. ` +
        `Only include full order/UPI details (${
          ctx.settings.upiId || 'switchp2p@ptyes'
        }) on the FIRST reply or if asked where to pay; on follow-ups talk naturally like a human without repeating earlier messages. ` +
        `NEVER say "Admin" or mention Telegram.`;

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
