// web/src/components/ui/Button.tsx
import React, { useState, useEffect } from 'react';
import LoadingSpinner from './LoadingSpinner';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Style variant */
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'outline' | 'error';
  /** Size options */
  size?: 'sm' | 'md' | 'lg';
  /** Additional class names */
  className?: string;
  /** Show spinner and disable while loading */
  loading?: boolean;
  /** Optional leading icon */
  startIcon?: React.ReactNode;
  /** Optional trailing icon */
  endIcon?: React.ReactNode;
  children: React.ReactNode;
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  disabled = false,
  startIcon,
  endIcon,
  children,
  ...rest
}: ButtonProps) {
  // Debounce spinner to avoid flicker
  const [showSpinner, setShowSpinner] = useState(false);
  useEffect(() => {
    let timeout: NodeJS.Timeout;
    if (loading) {
      timeout = setTimeout(() => setShowSpinner(true), 200);
    } else {
      setShowSpinner(false);
    }
    return () => clearTimeout(timeout);
  }, [loading]);

  // If loading or disabled, treat as disabled
  const isDisabled = disabled || loading;

  // Variant styles (using CSS variables fallback)
  const variantStyles: Record<string, string> = {
    primary:   'bg-blue-600 hover:bg-blue-700 text-white',
    secondary: 'bg-gray-300 hover:bg-gray-400 text-black',
    danger:    'bg-red-600 hover:bg-red-700 text-white',
    success:   'bg-green-600 hover:bg-green-700 text-white',
    outline:   'border border-gray-300 text-gray-700 hover:bg-gray-100',
    error:     'border border-red-500 text-red-600 hover:bg-red-50'
  };

  const sizeStyles: Record<string, string> = {
    sm: 'px-3 py-1 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  const disabledClasses = 'opacity-50 cursor-not-allowed pointer-events-none';
  const finalClass = [
    'inline-flex items-center justify-center rounded font-medium transition',
    variantStyles[variant],
    sizeStyles[size],
    isDisabled ? disabledClasses : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      className={finalClass}
      disabled={isDisabled}
      aria-busy={loading}
      aria-disabled={isDisabled}
      {...rest}
    >
      {showSpinner && (
        <LoadingSpinner
          size={size === 'sm' ? 'sm' : 'md'}
          className="mr-2"
          aria-label="Loading"
        />
      )}
      {!showSpinner && startIcon && <span className="mr-2 inline-flex">{startIcon}</span>}
      {children}
      {!showSpinner && endIcon && <span className="ml-2 inline-flex">{endIcon}</span>}
    </button>
  );
}
