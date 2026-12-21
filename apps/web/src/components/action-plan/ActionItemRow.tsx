import React, { memo } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';
import type { ActionItemDto, ActionItemStatus } from '@internship-os/shared-types';
import { Badge, ImportanceBadge } from '../ui/Badge';

export const ActionItemRow = memo(function ActionItemRow({
  item,
  onStatusChange,
  readOnly = false,
  disabled = false,
}: {
  item: ActionItemDto;
  onStatusChange?: (itemId: string, status: ActionItemStatus) => void;
  readOnly?: boolean;
  disabled?: boolean;
}) {
  const isCompleted = item.status === 'COMPLETED';
  const isDismissed = item.status === 'DISMISSED';

  return (
    <div
      className={[
        'flex flex-col gap-3 border-b border-border-default px-4 py-4 last:border-b-0 sm:flex-row sm:items-start sm:justify-between',
        isDismissed ? 'opacity-65' : '',
      ].join(' ')}
    >
      <div className="flex items-start gap-3">
        <div
          className={[
            'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border',
            isCompleted
              ? 'border-status-success bg-status-success-bg text-status-success'
              : 'border-border-strong bg-surface-raised text-ink-muted',
          ].join(' ')}
          aria-hidden="true"
        >
          {isCompleted ? <Check className="h-4 w-4 text-accent" strokeWidth={2} /> : null}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className={[
                'font-ui text-sm font-semibold',
                isCompleted ? 'text-ink-muted line-through' : 'text-ink-primary',
              ].join(' ')}
            >
              {item.title}
            </h3>
            {item.importance ? <ImportanceBadge importance={item.importance} /> : null}
            <Badge tone="neutral">{item.skillName}</Badge>
          </div>
          {item.description ? (
            <p className="mt-1 font-body text-sm text-ink-secondary">{item.description}</p>
          ) : null}
          {item.notes ? (
            <p className="mt-1.5 text-xs text-ink-muted">Note: {item.notes}</p>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 pl-9 sm:pl-0">
        <span className="ios-numeric text-xs text-ink-muted mr-2">Priority {item.priority}</span>
        {!readOnly && onStatusChange ? (
          isCompleted || isDismissed ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => onStatusChange(item.id, 'OPEN')}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-sm border border-border-strong px-2.5 text-xs font-ui font-medium text-ink-primary hover:bg-surface-sunken"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Reopen</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onStatusChange(item.id, 'COMPLETED')}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-sm border border-primary bg-btn-primary px-3 text-xs font-ui font-medium text-ink-on-dark hover:bg-btn-primary-hover"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Mark complete</span>
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onStatusChange(item.id, 'DISMISSED')}
                aria-label={`Dismiss ${item.title}`}
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border-default text-ink-muted hover:bg-surface-sunken hover:text-ink-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </>
          )
        ) : null}
      </div>
    </div>
  );
});
