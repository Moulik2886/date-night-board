import { io } from 'socket.io-client';

const RAW_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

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
