// File: web/src/lib/api/parents.ts
import type { Wrestler }     from '@/types/Wrestler';
import type { Tournament }   from '@/types/Tournament';
import type { Payment }      from '@/types/Payment';
import type { Subscription } from '@/types/Subscription';
import { authorizedFetch }   from '@/lib/api/client';

export interface ChildWithTournaments {
  child: Wrestler;
  tournaments: Tournament[];
}

export async function getParentChildren(parentId: number): Promise<ChildWithTournaments[]> {
  return authorizedFetch<ChildWithTournaments[]>(`/parents/${parentId}/children`);
}

export async function getChildRegistrations(
  parentId: number,
  childId: number
): Promise<Tournament[]> {
  return authorizedFetch<Tournament[]>(
    `/parents/${parentId}/children/${childId}/registrations`
  );
}

export async function getChildPayments(
  parentId: number,
  childId: number
): Promise<Payment[]> {
  return authorizedFetch<Payment[]>(
    `/parents/${parentId}/children/${childId}/payments`
  );
}

export async function getChildSubscriptions(
  parentId: number,
  childId: number
): Promise<Subscription[]> {
  return authorizedFetch<Subscription[]>(
    `/parents/${parentId}/children/${childId}/subscriptions`
  );
}
