import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AlertCircle } from 'lucide-react';
import { Button } from './Button';

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-2xl',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-primary/60 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} rounded-lg border border-border-default bg-surface-raised p-6 shadow-float ios-paper-grain my-8`}
      >
        <div className="mb-5 flex items-start justify-between gap-4 border-b border-border-default pb-4">
          <h2 id="modal-title" className="font-display text-2xl font-medium text-ink-primary">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-11 w-11 items-center justify-center rounded-sm text-ink-secondary hover:bg-surface-sunken"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-surface-sunken motion-reduce:animate-none ${className}`}
      aria-hidden="true"
    />
  );
}

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-md border border-border-default bg-surface p-8 text-center ios-paper-grain">
      <h3 className="font-ui text-lg font-semibold text-ink-primary">{title}</h3>
      <p className="mx-auto mt-2 max-w-md font-body text-base text-ink-secondary">{message}</p>
      {actionLabel && onAction ? (
        <div className="mt-6">
          <Button variant="accent" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      className="rounded-md border border-status-error-border bg-status-error-bg p-6 text-status-error"
      role="alert"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
        <div className="flex-1">
          <h3 className="font-ui text-base font-semibold">{title}</h3>
          <p className="mt-1 font-body text-sm text-ink-primary">{message}</p>
          {onRetry ? (
            <div className="mt-4">
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Try again
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
