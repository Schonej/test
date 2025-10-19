// File: web/src/app/login/page.tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import TextInput from '@/components/ui/TextInput';
import Button from '@/components/ui/Button';
import { setSession } from '@/lib/hooks/useSession';
import { login } from '@/lib/api/auth';
import Image from 'next/image';

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleLogin = async () => {
    if (!email || !password) {
      setMessage('Please enter both email and password.');
      return;
    }
    try {
      const data = await login(email, password);
      if (!data.token) {
        setMessage('Login succeeded but no token was returned.');
        return;
      }
      setSession(data.user, data.token);

      const role = data.user.roles?.[0];
      switch (role) {
        case 'Admin':
          router.push('/dashboard/admin');
          break;
        case 'SuperAdmin':
          router.push('/dashboard/superAdmin');
          break;
        case 'Coach':
          router.push('/dashboard/coach');
          break;
        case 'Wrestler':
          router.push('/dashboard/athlete');
          break;
        case 'Parent':
          router.push('/dashboard/parent');
          break;
        default:
          router.push('/dashboard');
      }
    } catch {
      setMessage('Invalid email or password.');
    }
  };

  return (
    <div className="min-h-screen flex w-full bg-[#232939] relative">
      {/* LEFT: Wrestling image, full height, overlay logo */}
      <div className="relative flex-1 min-h-screen hidden md:block">
        {/* BG image */}
        <Image
          src="/assets/png/Wrestling_Match.jpg"
          alt="Wrestling"
          fill
          className="object-cover"
          priority
          sizes="(min-width: 768px) 50vw, 100vw"
        />
        {/* Gradient from right to left (dark on right, clear on left) */}
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(to right, transparent 60%, #232939 100%)'
          }}
        />
        {/* Subtle right edge blur only */}
        <div
          className="absolute right-0 top-0 h-full w-36"
          style={{
            background: 'linear-gradient(to left, #23293999 50%, transparent 100%)',
            filter: 'blur(4px)'
          }}
        />
        {/* Logo, top-left */}
        <div className="absolute top-10 left-12 z-10">
          <Image
            src="/assets/png/SW_Logo_Light_Mode.png"
            alt="Smart Wrestler Logo"
            width={210}
            height={80}
            priority
            style={{ filter: 'drop-shadow(0 3px 16px #000a)' }}
          />
        </div>
      </div>

      {/* RIGHT: Login panel */}
      <div className="w-full md:w-[520px] min-h-screen flex items-center justify-center relative bg-[#232939]">
        <div className="w-full max-w-md rounded-2xl bg-[#232939dd] shadow-2xl border border-[#232939] p-10 mx-4">
          <h2 className="text-3xl font-bold mb-10 text-white text-center tracking-wide">
            Log In
          </h2>
          <form
            onSubmit={e => {
              e.preventDefault();
              handleLogin();
            }}
            className="flex flex-col gap-6"
            autoComplete="on"
          >
            <TextInput
              label="Email"
              type="email"
              value={email}
              onChange={setEmail}
              placeholder="your@email.com"
              className="text-lg"
              autoComplete="username"
              required
            />

            <TextInput
              label="Password"
              type="password"
              value={password}
              onChange={setPassword}
              placeholder="••••••••"
              className="text-lg"
              autoComplete="current-password"
              required
            />

            {message && (
              <div className="text-sm text-red-400 text-center">{message}</div>
            )}

            <Button
              type="submit"
              className="w-full h-12 text-lg font-bold rounded-lg bg-blue-500 hover:bg-blue-700 transition"
            >
              Log In
            </Button>
          </form>

          <div className="flex flex-col items-center mt-8">
            <a
              href="/register"
              className="text-sm text-blue-200 hover:underline font-medium"
            >
              Create Account
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
