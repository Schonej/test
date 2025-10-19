// File: components/ui/LoadingSpinner.tsx
'use client';

import React from 'react';

interface LoadingSpinnerProps {
  /** Spinner size */
  size?: 'sm' | 'md' | 'lg';
  /** Additional Tailwind classes */
  className?: string;
  /** Tailwind color class for the spinner border-top */
  colorClass?: string;
  /**
   * Optional label for assistive tech.
   * Will be announced by screen readers.
   */
  label?: string;
  /**
   * If true, renders the label visibly next to the spinner.
   * Otherwise, label is only for screen readers.
   */
  showLabel?: boolean;
}

export default function LoadingSpinner({
  size = 'md',
  className = '',
  colorClass = 'border-blue-500',
  label = 'Loading',
  showLabel = false,
}: LoadingSpinnerProps) {
  const sizeClasses: Record<typeof size, string> = {
    sm: 'h-4 w-4 border-2',
    md: 'h-6 w-6 border-4',
    lg: 'h-10 w-10 border-4',
  };

  return (
    <span role="status" className={`inline-flex items-center ${className}`}>
      <span
        className={[
          'animate-spin rounded-full border-t-transparent',
          colorClass,
          sizeClasses[size],
        ]
          .filter(Boolean)
          .join(' ')}
      />
      <span className={showLabel ? 'ml-2 text-sm' : 'sr-only'}>{label}</span>
    </span>
  );
}
