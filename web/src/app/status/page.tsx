// File: web/src/app/status/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import SectionWrapper from '@/components/layout/SectionWrapper';

interface ServiceStatus {
  name: string;
  status: 'operational' | 'degraded' | 'outage';
  lastChecked: string;
}

export default function SystemStatusPage() {
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStatus() {
      try {
        // In a real app, replace with actual API endpoint
        const res = await fetch('/api/status');
        if (!res.ok) throw new Error('Failed to load status');
        const data: ServiceStatus[] = await res.json();
        setServices(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchStatus();
  }, []);

  return (
    <SectionWrapper title="System Status">
      <div className="space-y-4">
        {loading ? (
          <p>Loading system status...</p>
        ) : (
          <ul className="divide-y divide-gray-200 dark:divide-zinc-700">
            {services.map(service => (
              <li key={service.name} className="py-4">
                <div className="flex justify-between items-center">
                  <span className="font-medium">{service.name}</span>
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold
                      ${service.status === 'operational' ? 'bg-green-100 text-green-800' : ''}
                      ${service.status === 'degraded'    ? 'bg-yellow-100 text-yellow-800' : ''}
                      ${service.status === 'outage'      ? 'bg-red-100 text-red-800' : ''}`}
                  >
                    {service.status.charAt(0).toUpperCase() + service.status.slice(1)}
                  </span>
                </div>
                <p className="text-xs text-gray-500">Last checked: {service.lastChecked}</p>
              </li>
            ))}
            {services.length === 0 && !loading && (
              <li className="py-4 text-gray-500">No status information available.</li>
            )}
          </ul>
        )}
      </div>
    </SectionWrapper>
  );
}
