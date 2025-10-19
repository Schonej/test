// web/src/components/layout/AppShell.tsx
'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Sidebar from './Sidebar';
import LoadingSpinner from '../ui/LoadingSpinner';
import GlobalFooter from './GlobalFooter';

import { useAuthStore } from '@/stores/useAuthStore';
import { useCoachStore } from '@/stores/useCoachStore';
import { useWrestlerStore } from '@/stores/useWrestlerStore';
import { useParentStore } from '@/stores/useParentStore';
import { useUiStore } from '@/stores/useUIStore';
//import SmartWrestlerLogo from '@/public/assets/svg/Smart_Wrestler_Logo_Dark_Mode_Transparent.svg';
import Image from "next/image";


export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Auth state
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  // UI alert
  const showAlert = useUiStore((s) => s.showAlert);

  // Public routes
  const isPublicPage =
    pathname === '/' ||
    pathname.startsWith('/login') ||
    pathname.startsWith('/register') ||
    pathname.startsWith('/about') ||
    pathname.startsWith('/contact') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/tournament');

  // Track which roles we've initialized
  const initialized = useRef<{ Coach?: boolean; Wrestler?: boolean; Parent?: boolean; Admin?: boolean; Staff?: boolean; SuperAdmin?: boolean }>({});

  useEffect(() => {
    if (!user || isPublicPage) return;

    const { id, roles, team } = user;

    // Coach data
    if (roles.includes('Coach') && !initialized.current.Coach) {
      initialized.current.Coach = true;
      (async () => {
        try {
          useCoachStore.getState().setCoachInfo(id, team?.id ?? null);
          await useCoachStore.getState().fetchMyWrestlers();
          await useCoachStore.getState().fetchMyTournaments();
          await useCoachStore.getState().fetchNotifications();
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load coach data';
          showAlert(msg);
        }
      })();
    }

    // Wrestler data
    if (roles.includes('Wrestler') && !initialized.current.Wrestler) {
      initialized.current.Wrestler = true;
      (async () => {
        try {
          await useWrestlerStore.getState().fetchWrestlerByUserId(id);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load wrestler data';
          showAlert(msg);
        }
      })();
    }

    // Parent data
    if (roles.includes('Parent') && !initialized.current.Parent) {
      initialized.current.Parent = true;
      (async () => {
        try {
          await useParentStore.getState().fetchChildren(id);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load parent data';
          showAlert(msg);
        }
      })();
    }
  }, [user, isPublicPage, showAlert]);

  // If navigating to a protected page without auth, show spinner
  if (!isPublicPage && !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-primary text-white">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-primary text-white font-abeezee">
      {/* Sidebar only for protected pages */}
      {!isPublicPage && <Sidebar />}

      <div className="flex flex-col flex-1 min-w-0">
      <header className="bg-primary border-b border-accent px-8 py-6 shadow font-rajdhani">
      <div className="flex flex-col items-center md:flex-row md:items-center md:justify-between max-w-7xl mx-auto">

    {/* LOGO */}
    <Link href="/" aria-label="Smart Wrestler Home" className="flex items-center space-x-2">
      <Image
        src="/assets/png/SW_Logo_Transparent.png"
        alt="Smart Wrestler Logo"
        width={322.3}
        height={135.82}
        priority
      />
    </Link>

    {/* NAVIGATION */}
    <nav className="flex-1 flex flex-col md:flex-row md:justify-end items-center md:space-x-8 mt-6 md:mt-0">
  {!isAuthenticated && (
    <>
      <Link href="/tournament" className="mx-2 py-2 px-3 hover:text-accent transition-colors">
        View Public Tournaments
      </Link>
      <Link href="/register" className="mx-2 py-2 px-3 hover:text-accent transition-colors">
        Host A Tournament
      </Link>
      <Link href="/register" className="mx-2 py-2 px-3 hover:text-accent transition-colors">
        Create Account
      </Link>
      <Link href="/login" className="mx-2 py-2 px-4 rounded-md font-bold bg-blue-100 text-primary ml-4">
        Log In
      </Link>
    </>
  )}

  {isAuthenticated && (
    <>
      <Link href="/tournament" className="mx-2 py-2 px-3 hover:text-accent transition-colors">
        Tournaments
      </Link>
      <Link href="/dashboard/admin/brackets" className="mx-2 py-2 px-3 hover:text-accent transition-colors">
        My Tournaments
      </Link>
      <Link href={`/dashboard/${user?.roles[0]?.toLowerCase()}/profile`} className="mx-2 py-2 px-3 hover:text-accent transition-colors">
        Account
      </Link>
      <Link
        href={`/dashboard/notifications`}
        className="mx-2 py-2 px-3 relative"
        aria-label="Notifications"
      >
        <span className="sr-only">Notifications</span>
        {/* Inbox SVG icon here */}
        <svg width="24" height="24" fill="none" className="inline-block align-middle text-accent" viewBox="0 0 24 24">
          <path d="M5 4a2 2 0 0 0-2 2v10a4 4 0 0 0 4 4h6a4 4 0 0 0 4-4V6a2 2 0 0 0-2-2H5zm0 2h10v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6zm1 5v2h8v-2H6z" fill="currentColor" />
        </svg>
      </Link>
      <button
        onClick={() => { useAuthStore.getState().logout(); window.location.href = '/'; }}
        className="mx-2 py-2 px-3 hover:text-accent transition-colors"
      >
        Log Out
      </button>
    </>
  )}
</nav>

  </div>
</header>


        <main className="flex-1 overflow-y-auto p-6">{children}</main>

        <GlobalFooter />
      </div>
    </div>
  );
}
