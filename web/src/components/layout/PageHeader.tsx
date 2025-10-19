// web/src/components/layout/PageHeader.tsx
'use client';

import React, { useEffect, memo } from 'react';
import Link from 'next/link';
import LoadingSpinner from '../ui/LoadingSpinner';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  action?: React.ReactNode;
  className?: string;
  loading?: boolean;
  error?: string;
}

function PageHeader({
  title,
  subtitle,
  backHref,
  action,
  className = '',
  loading = false,
  error,
}: PageHeaderProps) {
  useEffect(() => {
    if (!loading && !error) {
      document.title = `${title} | Smart Wrestler`;
    }
  }, [title, loading, error]);

  return (
    <header
      aria-labelledby="page-title"
      className={`flex flex-col md:flex-row md:items-center md:justify-between mb-8 inline-block ${className}`}
    >
      <div className="flex items-center gap-6 mb-4 md:mb-0">
        {backHref && (
          <Link
            href={backHref}
            className="text-base font-rajdhani text-accent hover:underline transition-colors"
            aria-label="Go back"
          >
            ← Back
          </Link>
        )}
        <div>
          {loading ? (
            <LoadingSpinner size="sm" />
          ) : (
            <h1
              id="page-title"
              className="text-3xl font-abeezee font-bold text-white tracking-wide"
            >
              {title}
            </h1>
          )}
          {error ? (
            <p className="text-base text-red-400 mt-2 font-rajdhani">{error}</p>
          ) : (
            subtitle && (
              <p className="text-base text-accent mt-2 font-rajdhani">
                {subtitle}
              </p>
            )
          )}
        </div>
      </div>
      {action && <div className="mt-4 md:mt-0">{action}</div>}
    </header>
  );
}

export default memo(PageHeader);
