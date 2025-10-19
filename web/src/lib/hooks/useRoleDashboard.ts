// File: lib/hooks/useRoleDashboard.ts
import { useEffect, useState } from 'react';
import { useSession } from '@/lib/hooks/useSession';
import { Wrestler } from '@/types/Wrestler';
import { getWrestlerInformation } from '@/lib/api/wrestler';

export function useWrestlerDashboard() {
  const { user, isAuthenticated, role } = useSession();
  const [wrestler, setWrestler] = useState<Wrestler | null>(null);
  const [wrestlerLoading, setWrestlerLoading] = useState(true);

  useEffect(() => {
    async function fetchWrestler() {
      if (user && role === 'Wrestler') {
        const result = await getWrestlerInformation(user.id);
        setWrestler(result);
      }
      setWrestlerLoading(false);
    }

    if (isAuthenticated) fetchWrestler();
  }, [user, role, isAuthenticated]);

  return {
    user,
    wrestler,
    loading: wrestlerLoading,
  };
}
