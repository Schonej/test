// web/src/components/layout/GlobalNavBar.tsx
'use client';

import React, { Fragment } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Menu, Transition } from '@headlessui/react';
import { Sun, Moon, Bell, Settings as Cog } from 'lucide-react';

//import SmartWrestlerLogo from '@/public/assets/svg/Smart_Wrestler_Logo_Dark_Mode_Transparent.svg';

import { useAuthStore } from '@/stores/useAuthStore';
import { useCoachStore } from '@/stores/useCoachStore';
import { useTheme } from '@/lib/hooks/useTheme';
import LoadingSpinner from '../ui/LoadingSpinner';

export default function GlobalNavBar() {
  const { user, logout } = useAuthStore(s => ({
    user: s.user,
    logout: s.logout,
  }));
  const notifications = useCoachStore(s => s.notifications || []);
  const notifLoading = useCoachStore(s => s.loading);
  const notifError = useCoachStore(s => s.error || []);
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();

  const rolePath = user?.roles?.[0]?.toLowerCase() ?? 'guest';

  return (
    <nav className="bg-primary shadow-none px-10 py-6 flex items-center justify-between font-rajdhani">
      {/* Left: logo & breadcrumb */}
      <div className="flex items-center space-x-6">
        <Link href="/" className="flex items-center" aria-label="Smart Wrestler Home">
        <Image
          src="/assets/png/SW_Logo_Transparent.png"
          alt="Smart Wrestler Logo"
          width={160}
          height={60}
          priority
        />
        </Link>
        <span className="text-gray-300 capitalize font-rajdhani text-base ml-2">
          {pathname === '/' ? 'home' : pathname.slice(1)}
        </span>
      </div>

      {/* Right: theme, notifications, user menu */}
      <div className="flex items-center space-x-4">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded hover:bg-accent/20"
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        {/* Notifications */}
        <Link
          href={`/dashboard/${rolePath}/notifications`}
          className="relative p-2 rounded hover:bg-accent/20"
          aria-label="View notifications"
        >
          {notifLoading ? (
            <LoadingSpinner size="sm" />
          ) : (
            <Bell
              size={20}
              className={notifError ? 'text-red-500' : 'text-white'}
            />
          )}
          {notifications.length > 0 && !notifLoading && (
            <span className="absolute top-0 right-0 inline-flex items-center justify-center h-4 w-4 text-xs font-bold text-white bg-red-600 rounded-full">
              {notifications.length}
            </span>
          )}
        </Link>

        {/* User avatar & menu */}
        {user && (
          <div className="relative">
            <Menu as={Fragment}>
              <Menu.Button className="flex items-center space-x-2 focus:outline-none">
                <Image
                  src={user.profile_picture_url ?? '/default-avatar.png'}
                  alt="User avatar"
                  width={32}
                  height={32}
                  className="rounded-full object-cover"
                />
                <span className="text-sm font-medium text-white">
                  {user.first_name}
                </span>
              </Menu.Button>
              <Transition
                as={Fragment}
                enter="transition ease-out duration-100"
                enterFrom="transform opacity-0 scale-95"
                enterTo="transform opacity-100 scale-100"
                leave="transition ease-in duration-75"
                leaveFrom="transform opacity-100 scale-100"
                leaveTo="transform opacity-0 scale-95"
              >
                <Menu.Items className="absolute right-0 mt-2 w-48 bg-primary text-white shadow-md rounded-md py-1 z-10 border border-accent">
                  {/* Profile */}
                  <Menu.Item>
                    {({ active }: { active: boolean }) => (
                      <Link
                        href={`/dashboard/${rolePath}/profile`}
                        className={`flex items-center px-4 py-2 text-sm ${
                          active ? 'bg-accent/10' : ''
                        }`}
                      >
                        <Cog className="mr-2" size={16} /> Profile
                      </Link>
                    )}
                  </Menu.Item>
                  {/* Settings */}
                  <Menu.Item>
                    {({ active }: { active: boolean }) => (
                      <Link
                        href="/settings"
                        className={`flex items-center px-4 py-2 text-sm ${
                          active ? 'bg-accent/10' : ''
                        }`}
                      >
                        <Cog className="mr-2" size={16} /> Settings
                      </Link>
                    )}
                  </Menu.Item>
                  <div className="border-t border-accent/30 my-1" />
                  {/* Logout */}
                  <Menu.Item>
                    {({ active }: { active: boolean }) => (
                      <button
                        onClick={logout}
                        className={`w-full flex items-center px-4 py-2 text-sm ${
                          active ? 'bg-accent/10' : ''
                        }`}
                      >
                        Logout
                      </button>
                    )}
                  </Menu.Item>
                </Menu.Items>
              </Transition>
            </Menu>
          </div>
        )}
      </div>
    </nav>
  );
}
