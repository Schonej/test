// web/src/components/layout/GlobalFooter.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import { Instagram, Facebook, Linkedin } from 'lucide-react';

export default function GlobalFooter() {
  const year = new Date().getFullYear();
  const version = process.env.NEXT_PUBLIC_APP_VERSION;

  return (
    <footer className="bg-primary text-white font-rajdhani px-6 pt-10 pb-4">
      <div className="max-w-6xl mx-auto flex flex-col items-center gap-6">
        {/* Top: Main footer links */}
        <div className="flex flex-wrap justify-center gap-8 mb-2">
          <Link href="/about" className="hover:text-accent transition-colors">About Us</Link>
          <Link href="/contact" className="hover:text-accent transition-colors">Contact</Link>
          <Link href="/privacy" className="hover:text-accent transition-colors">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-accent transition-colors">Terms of Use</Link>
        </div>
        {/* Second: Social icons */}
        <div className="flex gap-6 mb-2">
          <Link href="https://instagram.com/SmartWrestler" aria-label="Instagram" target="_blank" className="hover:text-accent transition-colors">
            <Instagram size={24} />
          </Link>
          <Link href="https://facebook.com/SmartWrestler" aria-label="Facebook" target="_blank" className="hover:text-accent transition-colors">
            <Facebook size={24} />
          </Link>
          <Link href="https://linkedin.com/company/smartwrestler" aria-label="LinkedIn" target="_blank" className="hover:text-accent transition-colors">
            <Linkedin size={24} />
          </Link>
        </div>
        {/* Bottom: Copyright and version */}
        <div className="w-full flex flex-col items-center mt-2 gap-1">
          <span className="font-abeezee text-base tracking-widest uppercase text-gray-300 opacity-80 text-center">
            © {year} – SMART WRESTLER
            {version ? ` • v${version}` : ''}
          </span>
        </div>
      </div>
    </footer>
  );
}
