// File: components/ui/Card.tsx
'use client';

import React, { KeyboardEvent, MouseEventHandler } from 'react';
import Link from 'next/link';
import LoadingSpinner from './LoadingSpinner';

export interface CardProps<C extends React.ElementType = 'div'> {
  /** Underlying element or component */
  as?: C;
  /** Optional card title */
  title?: React.ReactNode;
  /** Section heading level for the title */
  headingLevel?: 'h2' | 'h3' | 'h4' | 'h5';
  /** Card content */
  children: React.ReactNode;
  /** Additional classes */
  className?: string;
  /** Wrap content in a Next.js Link */
  hrefToPage?: string | null;
  /** Click handler for non-link cards */
  onClick?: (
    e: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>
  ) => void;
  /** Disable interactions and apply disabled style */
  disabled?: boolean;
  /** Show loading overlay */
  loading?: boolean;
}

export type PolymorphicCardProps<C extends React.ElementType> =
  CardProps<C> & Omit<React.ComponentPropsWithoutRef<C>, keyof CardProps<C>>;

export default function Card<C extends React.ElementType = 'div'>({
  as,
  title,
  headingLevel = 'h3',
  children,
  className = '',
  hrefToPage,
  onClick,
  disabled = false,
  loading = false,
  ...rest
}: PolymorphicCardProps<C>) {
  const Tag = as || 'div';
  const isClickable = Boolean(onClick) && !hrefToPage;
  const isDisabled = disabled;

  const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (!isClickable || isDisabled) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick?.(e);
    }
  };

  const baseClasses =
    'relative bg-white dark:bg-zinc-800 shadow-md rounded-2xl p-4 transition';
  const interactiveClasses = !isDisabled
    ? 'hover:shadow-lg cursor-pointer'
    : 'opacity-50 cursor-not-allowed pointer-events-none';
  const finalClass = `${baseClasses} ${interactiveClasses} ${className}`.trim();

  const TitleTag = headingLevel as keyof React.JSX.IntrinsicElements;

  const content = (
    <Tag
      className={finalClass}
      onClick={isClickable && !isDisabled ? (onClick as MouseEventHandler<HTMLElement>) : undefined}
      onKeyDown={handleKeyDown}
      aria-disabled={isDisabled || undefined}
      aria-busy={loading || undefined}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable && !isDisabled ? 0 : undefined}
      {...rest}
    >
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/75 dark:bg-zinc-900/75 rounded-2xl">
          <LoadingSpinner size="lg" />
        </div>
      )}
      {title && (
        <TitleTag className="text-lg font-semibold mb-3 dark:text-white">
          {title}
        </TitleTag>
      )}
      <div className={loading ? 'opacity-50' : undefined}>{children}</div>
    </Tag>
  );

  if (hrefToPage && !isDisabled) {
    return <Link href={hrefToPage}>{content}</Link>;
  }

  return content;
}
