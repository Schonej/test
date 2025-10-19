// File: components/ui/Toast.tsx
'use client';

import React, { useEffect, useRef } from 'react';

export type ToastType = 'success' | 'error' | 'info';
export type ToastPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export interface ToastProps {
  /** Message text */
  message: string;
  /** Visual variant */
  type?: ToastType;
  /** Auto-dismiss after this many ms */
  duration?: number;
  /** Called when toast should close */
  onClose: () => void;
  /** Optional action button label */
  actionLabel?: string;
  /** Called when action button is clicked */
  onAction?: () => void;
  /** Screen position */
  position?: ToastPosition;
}

export default function Toast({
  message,
  type = 'info',
  duration = 3000,
  onClose,
  actionLabel,
  onAction,
  position = 'bottom-right',
}: ToastProps) {
  // Timer ref must have an initial value
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    timerRef.current = setTimeout(onClose, duration);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [duration, onClose]);

  const typeClasses: Record<ToastType, string> = {
    success: 'bg-green-500 text-white',
    error:   'bg-red-600 text-white',
    info:    'bg-blue-500 text-white',
  };

  const positionClasses: Record<ToastPosition, string> = {
    'bottom-right': 'bottom-4 right-4',
    'bottom-left':  'bottom-4 left-4',
    'top-right':    'top-4 right-4',
    'top-left':     'top-4 left-4',
  };

  // Pause/resume on hover
  const pauseTimer = () => { if (timerRef.current) clearTimeout(timerRef.current); };
  const resumeTimer = () => { timerRef.current = setTimeout(onClose, duration); };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={`fixed z-50 w-full max-w-sm sm:max-w-md px-4 py-3 rounded shadow-lg transition-all duration-300 ease-in-out
        ${typeClasses[type]} ${positionClasses[position]}`}
      onMouseEnter={pauseTimer}
      onMouseLeave={resumeTimer}
    >
      <div className="flex items-center">
        <span className="flex-1">{message}</span>
        {actionLabel && onAction && (
          <button onClick={onAction} className="ml-4 text-sm underline">
            {actionLabel}
          </button>
        )}
        <button
          onClick={onClose}
          aria-label="Close toast"
          className="ml-2 font-bold text-xl leading-none"
        >
          &times;
        </button>
      </div>
    </div>
  );
}
