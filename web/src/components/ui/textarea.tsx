// web/src/components/ui/textarea.tsx
'use client';

import React, { useEffect, useRef } from 'react';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  className?: string;
  label?: string;
  id?: string;
  errorMessage?: string;
  autoResize?: boolean;
}

export const Textarea: React.FC<TextareaProps> = ({
  className = '',
  label,
  id,
  errorMessage,
  autoResize = false,
  ...props
}) => {
  const generatedId = id ?? label?.toLowerCase().replace(/\s+/g, '-') ?? undefined;
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoResize && textareaRef.current) {
      const textarea = textareaRef.current;
      const resize = () => {
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
      };
      resize();

      // Re-run on input
      const handleInput = () => resize();
      textarea.addEventListener('input', handleInput);

      return () => textarea.removeEventListener('input', handleInput);
    }
  }, [autoResize]);

  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={generatedId} className="text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <textarea
        id={generatedId}
        ref={textareaRef}
        {...props}
        className={`border rounded p-2 resize-none focus:outline-none focus:ring-2 ${
          errorMessage ? 'border-red-500 ring-red-500' : 'focus:ring-blue-500'
        } ${className}`}
      />
      {errorMessage && (
        <span className="text-sm text-red-600">{errorMessage}</span>
      )}
    </div>
  );
};
