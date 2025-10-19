// File: components/ui/Modal.tsx
'use client';

import React, { useEffect, useRef } from 'react';

interface ModalProps {
  title?: string;
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  closeOnBackdropClick?: boolean;
  hideClose?: boolean;
  size?: 'sm' | 'md' | 'lg' | 'full';
  className?: string;
  bodyClassName?: string;
}

export default function Modal({
  title,
  isOpen,
  onClose,
  children,
  closeOnBackdropClick = true,
  size = 'md',
  hideClose,
  className,
  bodyClassName,
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  // Focus trap & ESC close
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
          )
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    }

    if (isOpen) {
      previouslyFocused.current = document.activeElement as HTMLElement;
      document.body.style.overflow = 'hidden';
      document.addEventListener('keydown', handleKeyDown);
      setTimeout(() => dialogRef.current?.focus(), 0);
    } else {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused.current?.focus();
    }
    return () => {
      document.body.style.overflow = '';
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Sizing
  const sizeClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    full: 'w-full max-w-none',
  }[size];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-opacity duration-200"
      role="presentation"
      onClick={closeOnBackdropClick ? onClose : undefined}
      aria-hidden="true"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? 'modal-title' : undefined}
        aria-describedby="modal-content"
        tabIndex={-1}
        className={`bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl px-8 py-10 relative focus:outline-none font-rajdhani border border-accent/30 text-center ${sizeClasses} animate-fadein ${className || ''}`}
        onClick={e => e.stopPropagation()}
      >
        {/* Close button only if hideClose is NOT true */}
        {!hideClose && (
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="absolute top-2 right-3 text-accent hover:text-primary text-3xl font-bold transition"
          >
            ×
          </button>
        )}

        {title && (
          <h2
            id="modal-title"
            className="text-2xl font-bold mb-3 text-primary"
            style={{ letterSpacing: '0.01em' }}
          >
            {title}
          </h2>
        )}
        <div
          id="modal-content"
          className={`text-lg text-gray-700 dark:text-gray-100 mb-6 ${bodyClassName || ''}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
