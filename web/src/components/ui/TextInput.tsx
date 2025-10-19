// web/src/components/ui/TextInput.tsx
'use client';

import React, { useId } from 'react';
import LoadingSpinner from './LoadingSpinner';

export interface TextInputProps {
  /** Field label */
  label: string;
  /** Input type */
  type?: React.HTMLInputTypeAttribute;
  /** Controlled value */
  value: string;
  /** Called with new value on change */
  onChange: (val: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Additional wrapper classes for outer div */
  className?: string;
  /** HTML name attribute */
  name?: string;
  /** HTML id attribute (defaults to generated) */
  id?: string;
  /** Disable the field */
  disabled?: boolean;
  /** Show a loading spinner and disable */
  loading?: boolean;
  /** Render an error message below the input */
  errorMessage?: string;
  /** Pass extra Tailwind classes to the LABEL (header) */
  labelClassName?: string;
  /** Pass extra Tailwind classes to the INPUT field */
  inputClassName?: string;
  /** Tailwind autocomplete */
  autoComplete?: string;
  /** If true, the input is required */
  required?: boolean;

  /** Numeric step for type="number" (e.g., "0.1" or 0.5) */
  step?: number | string;

  /** ✅ Minimum value (applies when type="number") */
  min?: number | string;
}

export default function TextInput({
  label,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  className = '',
  name,
  id,
  disabled = false,
  loading = false,
  errorMessage,
  labelClassName = '',
  inputClassName = '',
  autoComplete,
  required = false,
  step,
  min,
}: TextInputProps) {
  // generate stable id if none provided
  const autoId = useId();
  const inputId = id ?? name ?? `${autoId}-input`;

  const isDisabled = disabled || loading;
  const hasError = Boolean(errorMessage);

  // Default styling
  const wrapperClasses = `mb-4 ${className}`;
  // allow labelClassName to completely override the color
  const labelBase = 'block mb-1 font-medium text-lg font-rajdhani';
  const labelColor = labelClassName ? labelClassName : 'text-gray-700 dark:text-white';
  const labelClasses = `${labelBase} ${labelColor}`;
  // allow inputClassName to completely override the input styling
  const baseInputClasses =
    'w-full p-3 border rounded focus:outline-none focus:ring-2 transition text-2xl font-abeezee dark:bg-zinc-800 dark:border-zinc-700 dark:text-white';
  const disabledClasses = 'opacity-50 cursor-not-allowed';
  const errorClasses = 'border-red-500 focus:ring-red-500';

  return (
    <div className={wrapperClasses}>
      <label htmlFor={inputId} className={labelClasses}>
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          name={name}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          placeholder={placeholder}
          disabled={isDisabled}
          aria-invalid={hasError}
          aria-describedby={hasError ? `${inputId}-error` : undefined}
          className={[
            baseInputClasses,
            isDisabled ? disabledClasses : '',
            hasError ? errorClasses : '',
            inputClassName ? inputClassName : '',
          ]
            .filter(Boolean)
            .join(' ')}
          autoComplete={autoComplete}
          // numeric-only props
          step={step}
          min={min}
        />
        {loading && (
          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
            <LoadingSpinner size="sm" />
          </div>
        )}
      </div>
      {hasError && (
        <p
          id={`${inputId}-error`}
          className="mt-1 text-sm text-red-600 dark:text-red-400"
        >
          {errorMessage}
        </p>
      )}
    </div>
  );
}
