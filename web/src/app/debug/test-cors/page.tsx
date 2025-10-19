// File: web/src/app/help/test-cors/page.tsx
'use client';

import { useEffect, useState } from 'react';
import PageWrapper from '@/components/layout/SectionWrapper';

type CorsTestResult = {
  ok: boolean;
  cors: boolean;
  origin: string;
  headers?: Record<string, string | string[] | undefined>;
  timestamp?: number;
};

function isCorsTestResult(x: unknown): x is CorsTestResult {
  return (
    typeof x === 'object' &&
    x !== null &&
    'ok' in x &&
    'cors' in x &&
    'origin' in x
  );
}

export default function TestCorsPage() {
  const [result, setResult] = useState<CorsTestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function runTest() {
      try {
        // pull accessToken out of the stored Token JSON
        let accessToken: string | null = null;
        try {
          const raw = localStorage.getItem('token');
          if (raw) {
            const parsed = JSON.parse(raw) as { accessToken?: string } | null;
            accessToken = parsed?.accessToken ?? null;
          }
        } catch {
          // ignore parse errors; treat as no token
        }

        const apiBase = process.env.NEXT_PUBLIC_API_URL ?? '';
        const url = `${apiBase || ''}/test-cors`;

        const headers: Record<string, string> = {
          // Intentionally include a non-simple header to trigger a preflight for CORS testing
          'Content-Type': 'application/json',
        };
        if (accessToken) {
          headers.Authorization = `Bearer ${accessToken}`;
        }

        const res = await fetch(url, {
          method: 'GET',
          headers,
          credentials: 'include',
          signal: controller.signal,
        });

        // surface HTTP errors clearly
        if (!res.ok) {
          let message = `${res.status} ${res.statusText}`;
          try {
            const body = (await res.json()) as unknown;
            if (typeof body === 'object' && body && 'error' in body) {
              const errVal = (body as { error?: unknown }).error;
              if (typeof errVal === 'string') message = errVal;
            }
          } catch {
            /* ignore non-JSON */
          }
          throw new Error(message);
        }

        const data = (await res.json()) as unknown;
        if (isCorsTestResult(data)) {
          setResult(data);
        } else {
          throw new Error('Unexpected response format');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error occurred');
      }
    }

    runTest();
    return () => controller.abort();
  }, []);

  return (
    <PageWrapper>
      <h1 className="text-2xl font-bold mb-4">🧪 CORS Debugger</h1>

      {error && <p className="text-red-600 font-mono">❌ Error: {error}</p>}

      {result ? (
        <pre className="bg-gray-100 p-4 text-sm overflow-auto rounded">
          {JSON.stringify(result, null, 2)}
        </pre>
      ) : (
        !error && <p className="text-gray-500 italic">Running test...</p>
      )}
    </PageWrapper>
  );
}
