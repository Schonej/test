// web/src/components/ui/SelectInput.tsx
'use client';

import React, {
  forwardRef,
  useMemo,
  useCallback,
  useId,
} from 'react';
import LoadingSpinner from './LoadingSpinner';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectInputProps {
  label: string;
  options: SelectOption[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
  labelClassName?: string;
  selectClassName?: string;
  name?: string;
  id?: string;
  disabled?: boolean;
  loading?: boolean;
  errorMessage?: string;
  size?: 'sm' | 'md' | 'lg';
  clearable?: boolean;
  required?: boolean;
  renderOption?: (opt: SelectOption) => React.ReactNode;
}

const sizeStyles: Record<NonNullable<SelectInputProps['size']>, string> = {
  sm: 'px-2 py-1 text-base',
  md: 'px-4 py-3 text-2xl',
  lg: 'px-5 py-4 text-3xl',
};

export const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(
  (
    {
      label,
      options,
      value,
      onChange,
      placeholder = 'Select an option',
      className = '',
      labelClassName = '',
      selectClassName = '',
      name,
      id,
      disabled = false,
      loading = false,
      errorMessage,
      size = 'md',
      clearable = false,
      renderOption,
      required = false,
    },
    ref
  ) => {
    const autoId = useId();
    const inputId =
      id ??
      name ??
      autoId.replace(/[:.]/g, '-'); // stable unique

    const hasError = Boolean(errorMessage);
    const isDisabled = disabled || loading;

    const optionElements = useMemo(() => {
      return options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {renderOption ? renderOption(opt) : opt.label}
        </option>
      ));
    }, [options, renderOption]);

    const handleClear = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        onChange('');
      },
      [onChange]
    );

    // Updated styles:
    const selectBase =
      'w-full appearance-none rounded-xl border bg-primary-950 text-white border-white font-rajdhani placeholder:text-[#a3a5af] text-2xl py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus:border-accent transition';

    const selectClasses = [
      selectBase,
      sizeStyles[size],
      isDisabled ? 'opacity-50 cursor-not-allowed' : '',
      hasError ? 'border-red-500 focus-visible:ring-red-500' : '',
      selectClassName ? selectClassName : '',
    ]
      .filter(Boolean)
      .join(' ');

    const labelBase = 'block mb-1 font-medium font-rajdhani text-lg';
    const labelColor = labelClassName ? labelClassName : 'text-white';
    const labelClasses = `${labelBase} ${labelColor}`;

    return (
      <div className={`mb-4 relative ${className}`}>
        {label && (
          <label
            htmlFor={inputId}
            className={labelClasses}
          >
            {label}
          </label>
        )}
        <div className="relative">
          <select
            id={inputId}
            name={name}
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            required={required}
            disabled={isDisabled}
            aria-invalid={hasError}
            aria-describedby={hasError ? `${inputId}-error` : undefined}
            className={selectClasses}
          >
            {placeholder && (
              <option value="" disabled hidden>
                {placeholder}
              </option>
            )}
            {optionElements}
          </select>
          {/* SVG arrow overlay */}
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-accent">
            <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path d="M19 9l-7 7-7-7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          {/* Loading spinner */}
          {loading && (
            <div className="pointer-events-none absolute right-10 top-1/2 -translate-y-1/2 flex items-center">
              <LoadingSpinner size="sm" />
            </div>
          )}
          {/* Clear button */}
          {clearable && value && !isDisabled && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear selection"
              className="absolute right-10 top-1/2 -translate-y-1/2 flex items-center text-gray-500 hover:text-gray-300"
            >
              ×
            </button>
          )}
        </div>
        {/* Error message */}
        {hasError && (
          <p
            id={`${inputId}-error`}
            className="mt-1 text-sm text-red-600"
          >
            {errorMessage}
          </p>
        )}
      </div>
    );
  }
);

SelectInput.displayName = 'SelectInput';

export default SelectInput;
