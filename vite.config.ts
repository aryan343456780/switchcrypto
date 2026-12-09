import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type Plugin } from 'vite';

interface ChatMessage {
  id: string;
  sender: 'user' | 'admin' | 'system';
  text: string;
  image?: string;
  time: string;
}

interface StoredOrder {
  id: string;
  mode: 'buy' | 'sell' | 'swap';
  fromAmount: number;
  fromCurrency: string;
  toAmount: number;
  toCurrency: string;
  network?: string;
  paymentMethod?: string;
  walletAddress: string;
  feeUsd: number;
  rate: number;
  status: 'awaiting_payment' | 'verifying' | 'completed' | 'rejected';
  txHash: string;
  utrNumber?: string;
  proofImage?: string;
  adminNote?: string;
  createdAt: string;
  messages: ChatMessage[];
}

interface StoreSettings {
  upiId: string;
  merchantName: string;
  rateBelow2L: number;
  rateAbove2L: number;
}

interface P2PStoreData {
  orders: StoredOrder[];
  settings: StoreSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'p2p-store.json');

const DEFAULT_STORE: P2PStoreData = {
  orders: [],
  settings: {
    upiId: 'switchcrypto@okaxis',
    merchantName: 'SwitchCrypto P2P Desk',
    rateBelow2L: 105,
    rateAbove2L: 95,
  },
};

function readStore(): P2PStoreData {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STORE_FILE, JSON.stringify(DEFAULT_STORE, null, 2));
      return structuredClone(DEFAULT_STORE);
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      settings: { ...DEFAULT_STORE.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return structuredClone(DEFAULT_STORE);
  }
}

function writeStore(store: P2PStoreData) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2));
}

function readJsonBody(req: any): Promise<any> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf-8');
        resolve(text ? JSON.parse(text) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: any, status: number, payload: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function binanceP2pPlugin(): Plugin {
  const binanceHandler = async (_req: unknown, res: any) => {
    try {
      const response = await fetch(
        'https://p2p.binance.com/bapi/c2c/v2/friendly/c2c/adv/search',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'Mozilla/5.0',
          },
          body: JSON.stringify({
            fiat: 'INR',
            page: 1,
            rows: 10,
            tradeType: 'BUY',
            asset: 'USDT',
            payTypes: ['UPI'],
            publisherType: null,
          }),
          signal: AbortSignal.timeout(5000),
        }
      );
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const json: any = await response.json();
      const prices: number[] = (json?.data || [])
        .map((item: any) => parseFloat(item?.adv?.price))
        .filter((n: number) => Number.isFinite(n) && n > 50);

      if (prices.length === 0) throw new Error('No Binance P2P offers');

      const top = prices.slice(0, 5).sort((a, b) => a - b);
      const median = top[Math.floor(top.length / 2)];

      sendJson(res, 200, {
        priceInr: Number(median.toFixed(2)),
        minPrice: top[0],
        maxPrice: top[top.length - 1],
        source: 'binance-p2p',
      });
    } catch {
      sendJson(res, 200, {
        priceInr: 105.0,
        minPrice: 103.5,
        maxPrice: 106.5,
        source: 'fallback',
      });
    }
  };

  const p2pApiMiddleware = async (req: any, res: any, next: () => void) => {
    const url: string = req.url || '';
    if (!url.startsWith('/api/p2p')) {
      next();
      return;
    }

    try {
      const cleanUrl = url.split('?')[0];
      const store = readStore();

      if (req.method === 'GET' && cleanUrl === '/api/p2p/state') {
        sendJson(res, 200, store);
        return;
      }

      if (req.method === 'POST' && cleanUrl === '/api/p2p/orders') {
        const body = await readJsonBody(req);
        const now = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        const newOrder: StoredOrder = {
          ...body,
          status: body.status || 'awaiting_payment',
          txHash: body.txHash || '',
          createdAt: body.createdAt || now,
          messages: Array.isArray(body.messages) && body.messages.length > 0
            ? body.messages
            : [
                {
                  id: `msg-${Date.now()}`,
                  sender: 'system',
                  text: `Order ${body.id} created. Please complete payment and upload your payment slip to notify the Escrow Desk.`,
                  time: now,
                },
              ],
        };
        store.orders = [newOrder, ...store.orders.filter((o) => o.id !== newOrder.id)];
        writeStore(store);
        sendJson(res, 200, { order: newOrder, store });
        return;
      }

      const proofMatch = cleanUrl.match(/^\/api\/p2p\/orders\/([^/]+)\/proof$/);
      if (req.method === 'POST' && proofMatch) {
        const orderId = decodeURIComponent(proofMatch[1]);
        const body = await readJsonBody(req);
        const order = store.orders.find((o) => o.id === orderId);
        if (!order) {
          sendJson(res, 404, { error: 'Order not found' });
          return;
        }
        const now = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        order.proofImage = body.proofImage || order.proofImage;
        order.utrNumber = body.utrNumber || order.utrNumber;
        order.status = 'verifying';
        order.messages.push({
          id: `msg-${Date.now()}`,
          sender: 'user',
          text: body.utrNumber
            ? `Payment proof uploaded. UTR / Ref: ${body.utrNumber}`
            : 'Payment proof slip uploaded for verification.',
          image: body.proofImage,
          time: now,
        });
        writeStore(store);
        sendJson(res, 200, { order, store });
        return;
      }

      const chatMatch = cleanUrl.match(/^\/api\/p2p\/orders\/([^/]+)\/chat$/);
      if (req.method === 'POST' && chatMatch) {
        const orderId = decodeURIComponent(chatMatch[1]);
        const body = await readJsonBody(req);
        const order = store.orders.find((o) => o.id === orderId);
        if (!order) {
          sendJson(res, 404, { error: 'Order not found' });
          return;
        }
        const now = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        order.messages.push({
          id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sender: body.sender === 'admin' ? 'admin' : 'user',
          text: String(body.text || ''),
          image: body.image,
          time: now,
        });
        writeStore(store);
        sendJson(res, 200, { order, store });
        return;
      }

      const statusMatch = cleanUrl.match(/^\/api\/p2p\/orders\/([^/]+)\/status$/);
      if (req.method === 'POST' && statusMatch) {
        const orderId = decodeURIComponent(statusMatch[1]);
        const body = await readJsonBody(req);
        const order = store.orders.find((o) => o.id === orderId);
        if (!order) {
          sendJson(res, 404, { error: 'Order not found' });
          return;
        }
        const now = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        });
        order.status = body.status || order.status;
        if (typeof body.txHash === 'string' && body.txHash.trim()) {
          order.txHash = body.txHash.trim();
        }
        if (typeof body.adminNote === 'string') {
          order.adminNote = body.adminNote;
        }
        const sysMsg =
          order.status === 'completed'
            ? `Payment verified! ${order.toAmount} ${order.toCurrency} sent to wallet.${
                order.txHash ? ` TxHash: ${order.txHash}` : ''
              }`
            : order.status === 'rejected'
            ? `Order flagged for review.${
                order.adminNote ? ` Reason: ${order.adminNote}` : ''
              }`
            : `Order status updated to ${order.status}.`;

        order.messages.push({
          id: `msg-${Date.now()}`,
          sender: 'system',
          text: sysMsg,
          time: now,
        });
        writeStore(store);
        sendJson(res, 200, { order, store });
        return;
      }

      if (req.method === 'POST' && cleanUrl === '/api/p2p/settings') {
        const body = await readJsonBody(req);
        store.settings = {
          upiId: String(body.upiId || store.settings.upiId).trim(),
          merchantName: String(body.merchantName || store.settings.merchantName).trim(),
          rateBelow2L: Number(body.rateBelow2L) || store.settings.rateBelow2L,
          rateAbove2L: Number(body.rateAbove2L) || store.settings.rateAbove2L,
        };
        writeStore(store);
        sendJson(res, 200, { settings: store.settings, store });
        return;
      }

      sendJson(res, 404, { error: 'Unknown P2P route' });
    } catch (err: any) {
      sendJson(res, 500, { error: err?.message || 'Internal error' });
    }
  };

  return {
    name: 'binance-p2p-proxy',
    configureServer(server) {
      server.middlewares.use('/api/binance-p2p-usdt', binanceHandler);
      server.middlewares.use(p2pApiMiddleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/binance-p2p-usdt', binanceHandler);
      server.middlewares.use(p2pApiMiddleware);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), binanceP2pPlugin()],
});
