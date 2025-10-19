// web/src/components/layout/AppLayout.tsx
'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useSession } from '@/lib/hooks/useSession';
import GlobalFooter from './GlobalFooter';
import Image from "next/image";
//import SmartWrestlerLogo from '@/public/assets/svg/Smart_Wrestler_Logo_Dark_Mode_Transparent.svg';


interface AppLayoutProps {
  children: React.ReactNode;
}

const ALLOWED_ROLES = [
  'admin',
  'coach',
  'parent',
  'wrestler',
  'staff',
  'volunteer',
  'superadmin',
  'referee',
];

export default function AppLayout({ children }: AppLayoutProps) {
  const pathname = usePathname();
  const { role } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const roleLower = role?.toLowerCase();
  const rolePath = roleLower && ALLOWED_ROLES.includes(roleLower) ? roleLower : null;
  const dashboardHref = rolePath ? `/dashboard/${rolePath}` : undefined;
  const profileHref = rolePath ? `/dashboard/${rolePath}/profile` : undefined;

  const links: { href: string; label: string }[] = [
    dashboardHref && { href: dashboardHref, label: 'Dashboard' },
    { href: '/tournaments', label: 'Tournaments' },
    profileHref && { href: profileHref, label: 'Profile' },
  ].filter(Boolean) as { href: string; label: string }[];

  function isActiveLink(href: string) {
    return pathname === href || pathname.startsWith(href + '/');
  }

  return (
    <div className="flex flex-col min-h-screen bg-primary text-white font-abeezee">
      {/* Accessibility: Skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-0 focus:left-0 bg-accent text-primary px-4 py-2 z-50 font-rajdhani rounded-xl"
      >
        Skip to content
      </a>

      {/* Header/Nav */}
      <header className="bg-primary py-6 px-6 shadow-lg font-rajdhani">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link href="/" className="flex items-center" aria-label="Smart Wrestler Home">
        <Image
          src="/assets/png/SW_Logo_Transparent.png"
          alt="Smart Wrestler Logo"
          width={160}
          height={60}
          priority
        />
        </Link>

          {/* Mobile menu button */}
          <button
            className="sm:hidden text-accent ml-2"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
          >
            ☰
          </button>

          <nav
            aria-label="Main navigation"
            className={`gap-10 items-center font-rajdhani text-lg ${
              mobileOpen ? 'flex flex-col absolute top-20 right-6 bg-primary rounded-xl py-6 px-10 shadow-lg z-50' : 'hidden'
            } sm:flex sm:static sm:flex-row sm:bg-transparent sm:rounded-none sm:py-0 sm:px-0 sm:shadow-none`}
          >
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActiveLink(href) ? 'page' : undefined}
                className={`px-3 py-1 rounded-xl transition-colors font-bold ${
                  isActiveLink(href)
                    ? 'bg-accent text-primary'
                    : 'text-white hover:bg-accent hover:text-primary'
                }`}
                onClick={() => setMobileOpen(false)}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main id="main-content" className="flex-grow px-6 py-8 max-w-7xl mx-auto w-full">
        {children}
      </main>

      <GlobalFooter />
    </div>
  );
}
