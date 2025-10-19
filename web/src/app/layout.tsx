// File: web/src/app/layout.tsx
'use client';

import '../styles/global.css';
import React, { useEffect } from 'react';
import AppShell from '@/components/layout/AppShell';
import { useAuthStore } from '@/stores/useAuthStore';
import { ABeeZee, Rajdhani } from 'next/font/google';

const abeezee = ABeeZee({ weight: '400', subsets: ['latin'], variable: '--font-abeezee' });
const rajdhani = Rajdhani({ weight: ['400', '700'], subsets: ['latin'], variable: '--font-rajdhani' });


export default function RootLayout({ children }: { children: React.ReactNode }) {
  const setUser = useAuthStore((s) => s.setUser);

  // Hydrate auth state from localStorage on initial load
  useEffect(() => {
    const raw = localStorage.getItem('user');
    if (raw) {
      try {
        const stored = JSON.parse(raw);
        setUser(stored);
      } catch {
        setUser(null);
      }
    }
  }, [setUser]);

  return (
    <html lang="en" className={`${abeezee.variable} ${rajdhani.variable}`}>
      <body className="bg-gray-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
