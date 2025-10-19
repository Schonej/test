'use client';

import React from 'react';
import Link from 'next/link';

export default function HomePage() {
  return (
    <main
      role="main"
      aria-labelledby="home-heading"
      className="flex flex-col justify-center min-h-[70vh] px-8 py-20 max-w-5xl mx-auto"
    >
      <h1
        id="home-heading"
        className="text-6xl font-display font-normal text-white mb-8 leading-tight"
      >
        Simple, powerful<br />
        tournament management<br />
        for youth wrestling
      </h1>

      <p className="text-lg text-zinc-200 mb-3 max-w-2xl">
        Smart Wrestler helps parents, coaches, and hosts create, manage, and track youth wrestling tournaments with ease.
      </p>
      <p className="text-base text-blue-200 mb-10 max-w-2xl">
        Built for the youth. Perfect for high school. Scales for college and adult events.
      </p>

      <div className="mt-8 flex justify-start">
      <Link
        href="/register"
        className="inline-block px-8 py-4 bg-accent text-primary font-rajdhani text-xl rounded-xl shadow-md hover:bg-accent/90 transition max-w-fit"
      >
        Host Your First Tournament
      </Link>
</div>


    </main>
  );
}
