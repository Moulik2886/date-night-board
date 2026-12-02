import { io } from 'socket.io-client';

const DEFAULT_PROD_API = 'https://date-night-board.onrender.com';
const RAW_BASE = (
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.PROD ? DEFAULT_PROD_API : '')
).replace(/\/+$/, '');

export function apiUrl(path) {
  if (!RAW_BASE) return path;
  return `${RAW_BASE}${path}`;
}

export function createAppSocket() {
  if (!RAW_BASE) {
    return io('/', { transports: ['websocket', 'polling'] });
  }
  const url = new URL(RAW_BASE);
  const basePath = url.pathname === '/' ? '' : url.pathname.replace(/\/+$/, '');
  return io(url.origin, {
    path: `${basePath}/socket.io`,
    transports: ['websocket', 'polling'],
  });
}

let wakeupStarted = false;
export function wakeServer() {
  if (wakeupStarted) return;
  wakeupStarted = true;
  fetch(apiUrl('/api/health')).catch(() => {});
}

export async function postJsonWithRetry(path, payload, { onSlow } = {}) {
  const slowTimer = setTimeout(() => onSlow?.(), 3500);
  try {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);
      try {
        const res = await fetch(apiUrl(path), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        const text = await res.text();
        let data = {};
        try {
          data = text ? JSON.parse(text) : {};
        } catch {
          data = {};
        }

        if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt === 0) {
          onSlow?.();
          await new Promise((r) => setTimeout(r, 2500));
          continue;
        }

        return { ok: res.ok, status: res.status, data };
      } catch (err) {
        clearTimeout(timeoutId);
        if (attempt === 0) {
          onSlow?.();
          await new Promise((r) => setTimeout(r, 2000));
          continue;
        }
        throw err;
      }
    }
    return { ok: false, status: 503, data: { error: 'Server is waking up. Please try again.' } };
  } finally {
    clearTimeout(slowTimer);
  }
}
