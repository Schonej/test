// web/src/components/layout/SectionWrapper.tsx
import React from 'react';
import LoadingSpinner from '../ui/LoadingSpinner';

export interface SectionWrapperProps {
  title?: string;
  children: React.ReactNode;
  className?: string;
  loading?: boolean;
  error?: string;
  id?: string;
}

function SectionWrapper({
  title,
  children,
  className = '',
  loading = false,
  error,
  id,
}: SectionWrapperProps) {
  // Derive a stable ID from title if none provided
  const sectionId = id
    ? id
    : title
    ? title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
    : undefined;

  return (
    <section
      id={sectionId}
      aria-labelledby={title && sectionId ? `${sectionId}-header` : undefined}
      className={`relative mb-10 ${className}`}
    >
      {title && (
        <h3
          id={`${sectionId}-header`}
          className="text-xl font-rajdhani font-bold mb-4 text-white tracking-wide"
        >
          {title}
        </h3>
      )}

      {/* Error banner for accessibility */}
      {error && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-4 p-3 bg-red-500/10 text-red-400 rounded-lg font-rajdhani font-bold"
        >
          {error}
        </div>
      )}

      <div className="bg-primary rounded-xl shadow-lg p-6 border border-accent/30">
        {children}
      </div>

      {/* Loading overlay */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="absolute inset-0 flex items-center justify-center bg-primary/80 rounded-xl"
        >
          <LoadingSpinner size="lg" />
        </div>
      )}
    </section>
  );
}

export default React.memo(SectionWrapper);
