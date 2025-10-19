// web/src/components/ui/ActionButton.tsx
'use client';

import React from 'react';
import Link from 'next/link';
import LoadingSpinner from './LoadingSpinner';

export interface ActionButtonProps {
  /** Optional navigation target */
  href?: string;
  /** Optional click handler */
  onClick?: (
    e: React.MouseEvent<HTMLButtonElement> | React.MouseEvent<HTMLAnchorElement>
  ) => void;
  /** Button label text */
  label: string;
  /** Use primary style */
  primary?: boolean;
  /** Optional class overrides */
  className?: string;
  /** Disable interactions */
  disabled?: boolean;
  /** Show loading state instead of label */
  loading?: boolean;
  /** HTML button type (only applies when no href) */
  type?: 'button' | 'submit' | 'reset';
  /** Accessibility label (for icon-only or more context) */
  ariaLabel?: string;
}

export default function ActionButton({
  href,
  onClick,
  label,
  primary = false,
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  ariaLabel,
}: ActionButtonProps) {
  const baseClasses =
    'inline-flex items-center justify-center text-center px-4 py-2 rounded text-sm font-medium transition';
  const enabledClasses = primary
    ? 'bg-blue-600 text-white hover:bg-blue-700'
    : 'bg-gray-200 text-gray-800 hover:bg-gray-300';
  const disabledClasses = 'opacity-50 cursor-not-allowed pointer-events-none';

  const isDisabled = disabled || loading;
  const styleClasses = isDisabled ? disabledClasses : enabledClasses;
  const finalClass = [baseClasses, styleClasses, className].filter(Boolean).join(' ');

  // Add aria-busy when loading
  const busyProps = loading ? { 'aria-busy': 'true' as const } : {};

  // Helper to detect external links
  const isExternalLink = href ? /^https?:\/\//.test(href) : false;

  // Render non-interactive span if disabled/loading and no href
  if (isDisabled && !href) {
    return (
      <span
        role="button"
        tabIndex={0}
        aria-disabled="true"
        aria-label={ariaLabel}
        className={finalClass}
        {...busyProps}
      >
        {loading ? <LoadingSpinner size="sm" className="mr-2" /> : label}
      </span>
    );
  }

  // Render Link when href provided and not disabled/loading
  if (href && !isDisabled) {
    // External vs. internal
    if (isExternalLink) {
      return (
        <a
          href={href}
          onClick={onClick}
          aria-label={ariaLabel}
          className={finalClass}
          target="_blank"
          rel="noopener noreferrer"
          {...busyProps}
        >
          {loading ? <LoadingSpinner size="sm" className="mr-2" /> : label}
        </a>
      );
    }
    return (
      <Link href={href} onClick={onClick} aria-label={ariaLabel} className={finalClass} {...busyProps}>
        {loading ? <LoadingSpinner size="sm" className="mr-2" /> : label}
      </Link>
    );
  }

  // Default: interactive button
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      aria-label={ariaLabel}
      className={finalClass}
      {...busyProps}
    >
      {loading ? <LoadingSpinner size="sm" className="mr-2" /> : label}
    </button>
  );
}
