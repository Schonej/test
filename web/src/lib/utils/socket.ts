'use client';

import { io, Socket } from 'socket.io-client';

// If you store the JWT elsewhere, tweak this.
function getToken(): string | undefined {
  try {
    // Prefer localStorage
    const ls = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (ls) return ls;

    // Optional cookie fallback
    if (typeof document !== 'undefined') {
      const m = document.cookie.match(/(?:^|;\s*)token=([^;]+)/);
      if (m) return decodeURIComponent(m[1]);
    }
  } catch {
    /* ignore */
  }
  return undefined;
}

let socket: Socket;

// Guard for SSR
if (typeof window !== 'undefined') {
  socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || '', {
    // If your backend is same-origin behind a proxy, '' works.
    // Otherwise set NEXT_PUBLIC_SOCKET_URL to https://api.yourdomain.com
    autoConnect: true,
    transports: ['websocket'], // more reliable on Vercel
    withCredentials: true,
    auth: { token: getToken() },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 500,
    reconnectionDelayMax: 3000,
  });

  socket.on('connect_error', (err) => {
    // Helpful when the JWT is missing/expired
    // eslint-disable-next-line no-console
    console.error('🔌 socket connect_error:', err?.message || err);
  });

  socket.on('disconnect', (reason) => {
    // eslint-disable-next-line no-console
    console.log('🔌 socket disconnected:', reason);
  });

  socket.on('connect', () => {
    // eslint-disable-next-line no-console
    console.log('🔌 socket connected:', socket.id);
  });
}

// Call this after login/logout to rotate the token and reconnect.
export function refreshAuthToken(token?: string) {
  if (!socket) return;
  socket.auth = { token: token ?? getToken() };
  if (socket.connected) {
    socket.disconnect();
  }
  socket.connect();
}

export default socket!;
