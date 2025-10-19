// File: web/src/app/dashboard/page.tsx
'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/hooks/useSession';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { Role } from '@/constants/enums';

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useSession();

  useEffect(() => {
    if (!isAuthenticated || !user) return;

    const roles = user.roles;

    if (roles.includes(Role.Admin) || 
    //roles.includes(Role.SuperAdmin) || 
    roles.includes(Role.Staff)) {
      router.push('/dashboard/admin');
    } else if (roles.includes(Role.Coach)) {
      router.push('/dashboard/coach');
    } else if (roles.includes(Role.Wrestler)) {
      router.push('/dashboard/athlete');
    } else {
      router.push('/'); // fallback or 404
    }
  }, [user, isAuthenticated, router]);

  if (!isAuthenticated || !user) {
    return (
      <div className="p-6">
        <LoadingSpinner size="lg" />
        <p className="text-center text-gray-600 mt-2">Redirecting to your dashboard...</p>
      </div>
    );
  }

  return null;
}
