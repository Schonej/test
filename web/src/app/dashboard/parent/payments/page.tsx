// File: web/src/app/dashboard/parent/payments/page.tsx
'use client';

import React, { useEffect } from 'react';
import PageHeader from '@/components/layout/PageHeader';
import SectionWrapper from '@/components/layout/SectionWrapper';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import type { Payment } from '@/types/Payment';
import { useAuthStore } from '@/stores/useAuthStore';
import { useParentStore } from '@/stores/useParentStore';

export default function ParentPaymentsPage() {
  const user = useAuthStore((s) => s.user);
  const parentId = user?.id;

  // children: array of { child, tournaments }
  const { children, fetchChildren, payments, fetchPayments, loading } = useParentStore((s) => ({
    children: s.children,
    fetchChildren: s.fetchChildren,
    payments: s.payments,
    fetchPayments: s.fetchPayments,
    loading: s.loading,
  }));

  // Load children and their payments
  useEffect(() => {
    if (!parentId) return;
    fetchChildren(parentId);
  }, [parentId, fetchChildren]);

  useEffect(() => {
    if (!parentId || !children) return;
    children.forEach(({ child }) => {
      fetchPayments(parentId, child.id);
    });
  }, [parentId, children, fetchPayments]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Flatten payments record to list
  const paymentList: Payment[] = Object.values(payments).flat();

  return (
    <div className="p-6 space-y-6">
      <PageHeader title="💳 Payment History" />

      {paymentList.length === 0 ? (
        <p className="text-gray-600 italic">
          You have no recorded payments yet.
        </p>
      ) : (
        <SectionWrapper>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr>
                <th className="border-b py-2 px-3">Date</th>
                <th className="border-b py-2 px-3">Child</th>
                <th className="border-b py-2 px-3">Description</th>
                <th className="border-b py-2 px-3">Amount</th>
                <th className="border-b py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {paymentList.map((p: Payment) => (
                <tr key={p.id} className="hover:bg-gray-50 dark:hover:bg-zinc-700">
                  <td className="py-2 px-3">
                    {p.created_at
                      ? new Date(p.created_at).toLocaleDateString()
                      : '—'}
                  </td>
                  <td className="py-2 px-3">{p.childName || '—'}</td>
                  <td className="py-2 px-3">{p.name}</td>
                  <td className="py-2 px-3">${p.amount.toFixed(2)}</td>
                  <td className="py-2 px-3">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </SectionWrapper>
      )}
    </div>
  );
}
