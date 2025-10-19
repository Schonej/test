'use client';

import React from 'react';
import PageHeader from '@/components/layout/PageHeader';
import SectionHeader from '@/components/layout/SectionWrapper';

export default function AnalyticsPage() {
  return (
    <>
      <PageHeader title="📊 Super Admin Analytics" />

      <SectionHeader title="System Metrics Overview">
        <div className="grid gap-4 text-sm text-gray-600 dark:text-gray-300">
          <div className="p-4 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded shadow">
            <p><strong>Tournaments Hosted:</strong> [Coming soon]</p>
          </div>

          <div className="p-4 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded shadow">
            <p><strong>Active Users:</strong> [Coming soon]</p>
          </div>

          <div className="p-4 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded shadow">
            <p><strong>Top States:</strong> [Coming soon]</p>
          </div>

          <div className="p-4 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 rounded shadow">
            <p><strong>Subscription Tier Breakdown:</strong> [Coming soon]</p>
          </div>
        </div>
      </SectionHeader>
    </>
  );
}
