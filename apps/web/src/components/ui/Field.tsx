import React from 'react';
import { AlertCircle } from 'lucide-react';

interface FieldWrapperProps {
  id: string;
  label: string;
  required?: boolean;
  helperText?: string;
  error?: string;
  children: React.ReactNode;
}

function FieldWrapper({ id, label, required, helperText, error, children }: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-ui font-medium text-ink-secondary">
        {label}
        {required ? (
          <span className="ml-1 text-status-error" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="flex items-center gap-1 text-xs text-status-error" role="alert">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : helperText ? (
        <p id={`${id}-helper`} className="text-xs text-ink-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}

const fieldControlClasses =
  'w-full rounded-full border bg-surface-sunken/85 px-4 py-2.5 text-sm text-ink-primary shadow-emboss-inset placeholder:text-ink-muted transition-all duration-200 focus:border-accent focus:bg-surface-raised focus:outline-none min-h-[46px]';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export function Input({ id, label, required, helperText, error, className = '', ...props }: InputProps) {
  const fieldId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <FieldWrapper id={fieldId} label={label} required={required} helperText={helperText} error={error}>
      <input
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fieldId}-error` : helperText ? `${fieldId}-helper` : undefined}
        className={[
          fieldControlClasses,
          error ? 'border-status-error' : 'border-border-default',
          className,
        ].join(' ')}
        {...props}
      />
    </FieldWrapper>
  );
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export function Textarea({
  id,
  label,
  required,
  helperText,
  error,
  className = '',
  rows = 3,
  ...props
}: TextareaProps) {
  const fieldId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <FieldWrapper id={fieldId} label={label} required={required} helperText={helperText} error={error}>
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        aria-invalid={Boolean(error)}
        className={[
          fieldControlClasses,
          'rounded-md min-h-[96px] resize-y py-3',
          error ? 'border-status-error' : 'border-border-default',
          className,
        ].join(' ')}
        {...props}
      />
    </FieldWrapper>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  helperText?: string;
  error?: string;
  children: React.ReactNode;
}

export function Select({
  id,
  label,
  required,
  helperText,
  error,
  className = '',
  children,
  ...props
}: SelectProps) {
  const fieldId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <FieldWrapper id={fieldId} label={label} required={required} helperText={helperText} error={error}>
      <select
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        className={[
          fieldControlClasses,
          error ? 'border-status-error' : 'border-border-default',
          className,
        ].join(' ')}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}
