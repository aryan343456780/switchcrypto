import { useCallback, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from 'firebase/auth';
import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_USDT_TIERS,
  type ChatMessage,
  type EscrowStatus,
  type OrderRecord,
  type OrderStatus,
  type P2PSettings,
} from '../data/currencies';
import { auth, db } from '../lib/firebase';

const DEFAULT_SETTINGS: P2PSettings = {
  upiId: 'switchp2p@ptyes',
  merchantName: 'SwitchCrypto P2P Desk',
  upiQrImage: '',
  cardPaymentLink: '',
  bankName: 'Partner Escrow Settlement Bank',
  bankAccountName: 'SwitchCrypto P2P Desk',
  bankAccountNumber: '50200084192045',
  bankIfscOrBic: 'HDFC0000240',
  sepaIban: 'DE89 3704 0044 0532 0130 00',
  sepaBic: 'COBADEFFXXX',
  rateBelow2L: 105.65,
  rateAbove2L: 95.05,
  usdtTiers: DEFAULT_USDT_TIERS,
  trc20DepositAddress: 'TKMPRXVwLLESwAm1z4BSzha1V98AkzkNoK',
  evmDepositAddress: '0x4AcAde2d2ceEa36eE0F4588DF15F2C9da316A258',
  btcDepositAddress: 'bc1qvdfe2dzvrkxeyxy8cjgrt9wlt47tzlwglcxr08',
};

function isSignedInAuthUser(user: User | null): boolean {
  if (!user || user.isAnonymous) return false;
  return user.providerData.some(
    (p) => p.providerId === 'google.com' || p.providerId === 'password'
  );
}

export function useP2PStore() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [settings, setSettings] = useState<P2PSettings>(DEFAULT_SETTINGS);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  const isLoggedIn = isSignedInAuthUser(authUser);

  // 1. Firebase Auth listener + redirect completion + server-verified Admin check
  useEffect(() => {
    getRedirectResult(auth).catch(() => {
      // Ignore redirect errors when no pending redirect exists
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (isSignedInAuthUser(user)) {
        try {
          await getDoc(doc(db, 'p2p_admin', 'access'));
          setIsAdmin(true);
        } catch {
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  // 2. Real-time Firestore listener for P2P Settings (public read)
  useEffect(() => {
    const settingsRef = doc(db, 'p2p_settings', 'config');
    const unsub = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const remote = snap.data() as Partial<P2PSettings>;
          setSettings({
            ...DEFAULT_SETTINGS,
            ...remote,
            usdtTiers: {
              ...DEFAULT_USDT_TIERS,
              ...(remote.usdtTiers || {}),
            },
          });
        }
      },
      () => {
        // Fallback to default settings if unreachable
      }
    );
    return () => unsub();
  }, []);

  // 3. Real-time Firestore listener for P2P Orders (Admin sees all; Buyer sees own orders)
  useEffect(() => {
    if (!authUser || !isSignedInAuthUser(authUser)) {
      setOrders([]);
      return;
    }

    const ordersRef = collection(db, 'p2p_orders');
    const q = isAdmin
      ? query(ordersRef)
      : query(ordersRef, where('buyerUid', '==', authUser.uid));

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as OrderRecord);
        list.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
        setOrders(list);
      },
      () => {
        // Ignore transient permission errors during auth switches
      }
    );

    return () => unsub();
  }, [authUser?.uid, isAdmin]);

  const createOrder = useCallback(async (order: OrderRecord): Promise<OrderRecord> => {
    const current = auth.currentUser;
    if (!current || !isSignedInAuthUser(current)) {
      throw new Error('Please sign in with Google to place an order.');
    }

    const payload: OrderRecord = {
      ...order,
      buyerUid: current.uid,
      buyerEmail: current.email || '',
      buyerName: current.displayName || '',
      createdAtMs: Date.now(),
      txHash: order.txHash || '',
    };

    const cleanPayload = JSON.parse(JSON.stringify(payload)) as OrderRecord;
    await setDoc(doc(db, 'p2p_orders', cleanPayload.id), cleanPayload);
    return cleanPayload;
  }, []);

  const uploadProof = useCallback(
    async (orderId: string, proofImage: string, utrNumber: string) => {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const msg: ChatMessage = {
        id: `msg-${Date.now()}`,
        sender: 'user',
        text: utrNumber
          ? `Payment proof uploaded. UTR / Ref: ${utrNumber}`
          : 'Payment proof slip uploaded for verification.',
        image: proofImage,
        time: now,
      };

      const orderRef = doc(db, 'p2p_orders', orderId);
      await updateDoc(orderRef, {
        status: 'verifying' as OrderStatus,
        paidAtMs: Date.now(),
        proofImage,
        utrNumber: utrNumber || '',
        messages: arrayUnion(msg),
      });
    },
    []
  );

  const cancelOrder = useCallback(
    async (orderId: string, reason?: string) => {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const trimmedReason = reason?.trim() || 'Cancelled by customer';
      const sysMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        sender: 'system',
        text: `Transaction cancelled by buyer (${trimmedReason}).`,
        time: now,
      };
      await updateDoc(doc(db, 'p2p_orders', orderId), {
        status: 'cancelled' as OrderStatus,
        cancelReason: trimmedReason,
        messages: arrayUnion(sysMsg),
      });
    },
    []
  );

  const fileAppeal = useCallback(async (orderId: string, reason: string) => {
    const now = new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
    const cleanReason =
      reason.trim() || 'Payment completed, awaiting crypto release after 30m timer.';
    const sysMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'system',
      text: `Escrow Appeal filed by buyer: ${cleanReason}`,
      time: now,
    };
    await updateDoc(doc(db, 'p2p_orders', orderId), {
      status: 'appealed' as OrderStatus,
      appealReason: cleanReason,
      appealedAtMs: Date.now(),
      messages: arrayUnion(sysMsg),
    });
  }, []);

  const sendChatMessage = useCallback(
    async (
      orderId: string,
      sender: 'user' | 'admin' | 'escrow',
      text: string,
      image?: string
    ) => {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const msg: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender,
        text,
        time: now,
        ...(image ? { image } : {}),
      };

      await updateDoc(doc(db, 'p2p_orders', orderId), {
        messages: arrayUnion(msg),
      });
    },
    []
  );

  const updateEscrowControl = useCallback(
    async (
      orderId: string,
      escrowStatus: EscrowStatus,
      escrowMessage?: string
    ) => {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const statusLabelMap: Record<EscrowStatus, string> = {
        not_locked: 'Not Locked',
        escrow_held: 'Funds Held in Escrow',
        dispute_review: 'Dispute Under Escrow Review',
        escrow_released: 'Escrow Released',
        escrow_refunded: 'Escrow Refunded',
        cancelled: 'Escrow Closed',
      };
      const cleanNote = escrowMessage?.trim() || '';
      const msg: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'escrow',
        text: cleanNote
          ? `[${statusLabelMap[escrowStatus]}] ${cleanNote}`
          : `Escrow status updated by Admin: ${statusLabelMap[escrowStatus]}`,
        time: now,
      };
      const updates: Record<string, unknown> = {
        escrowStatus,
        messages: arrayUnion(msg),
      };
      if (cleanNote) {
        updates.escrowNote = cleanNote;
      }
      await updateDoc(doc(db, 'p2p_orders', orderId), updates);
    },
    []
  );

  const updateOrderStatus = useCallback(
    async (
      orderId: string,
      status: OrderStatus,
      txHash?: string,
      adminNote?: string
    ) => {
      const now = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const existing = orders.find((o) => o.id === orderId);
      const nextHash = txHash?.trim() || existing?.txHash || '';

      const sysText =
        status === 'completed'
          ? `Payment verified! ${existing?.toAmount ?? ''} ${
              existing?.toCurrency ?? ''
            } sent to wallet.${nextHash ? ` TxHash: ${nextHash}` : ''}`
          : status === 'rejected'
          ? `Order flagged for review.${adminNote ? ` Reason: ${adminNote}` : ''}`
          : `Order status updated to ${status}.`;

      const sysMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        sender: 'system',
        text: sysText,
        time: now,
      };

      await updateDoc(doc(db, 'p2p_orders', orderId), {
        status,
        txHash: nextHash,
        adminNote: adminNote ?? existing?.adminNote ?? '',
        ...(status === 'completed'
          ? { escrowStatus: 'escrow_released' as EscrowStatus }
          : {}),
        messages: arrayUnion(sysMsg),
      });
    },
    [orders]
  );

  const deleteOrder = useCallback(async (orderId: string) => {
    await deleteDoc(doc(db, 'p2p_orders', orderId));
  }, []);

  const updateSettings = useCallback(async (nextSettings: P2PSettings) => {
    const clean = JSON.parse(JSON.stringify(nextSettings)) as P2PSettings;
    await setDoc(doc(db, 'p2p_settings', 'config'), clean, { merge: true });
    setSettings(clean);
  }, []);

  const userGoogleSignIn = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      if (
        err?.code === 'auth/popup-blocked' ||
        err?.code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, provider);
        return;
      }
      throw err;
    }
  }, []);

  const userSignIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const userResetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const userSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  return {
    orders,
    settings,
    isAdmin,
    isLoggedIn,
    authLoading,
    userEmail: isLoggedIn ? authUser?.email || authUser?.displayName || null : null,
    adminEmail: isAdmin ? authUser?.email || null : null,
    createOrder,
    uploadProof,
    cancelOrder,
    fileAppeal,
    sendChatMessage,
    updateEscrowControl,
    updateOrderStatus,
    deleteOrder,
    updateSettings,
    userGoogleSignIn,
    userSignIn,
    userResetPassword,
    userSignOut,
  };
}
