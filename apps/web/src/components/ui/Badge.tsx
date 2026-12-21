import React from 'react';
import { AlertCircle, CheckCircle2, Clock, ShieldCheck, ShieldAlert } from 'lucide-react';
import type { ReadinessTier, SkillImportance, VerificationStatus } from '@internship-os/shared-types';
import { formatImportanceLabel, formatTierLabel } from '../../lib/format';

type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'accent';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-surface-sunken text-ink-secondary border-border-default',
  success: 'bg-status-success-bg text-status-success border-status-success-border',
  warning: 'bg-status-warning-bg text-status-warning-text border-status-warning-border',
  error: 'bg-status-error-bg text-status-error border-status-error-border',
  accent: 'bg-status-warning-bg text-accent border-accent',
};

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-ui font-medium',
        toneClasses[tone],
        className,
      ].join(' ')}
    >
      {children}
    </span>
  );
}

export function TierBadge({ tier }: { tier: ReadinessTier }) {
  const tone: BadgeTone =
    tier === 'READY'
      ? 'success'
      : tier === 'CLOSE'
        ? 'accent'
        : tier === 'NEEDS_WORK'
          ? 'warning'
          : 'neutral';

  return (
    <Badge tone={tone}>
      {tier === 'READY' ? (
        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
      ) : tier === 'CLOSE' ? (
        <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
      ) : tier === 'NEEDS_WORK' ? (
        <AlertCircle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
      ) : (
        <Clock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
      )}
      <span>{formatTierLabel(tier)}</span>
    </Badge>
  );
}

export function ImportanceBadge({ importance }: { importance: SkillImportance }) {
  if (importance === 'CORE') {
    return (
      <Badge tone="error" className="font-semibold">
        <ShieldAlert className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
        <span>CORE</span>
      </Badge>
    );
  }
  return <Badge tone="neutral">{formatImportanceLabel(importance)}</Badge>;
}

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  if (status === 'VERIFIED') {
    return (
      <Badge tone="success">
        <CheckCircle2 className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} aria-hidden="true" />
        <span>Verified URL</span>
      </Badge>
    );
  }
  if (status === 'PENDING') {
    return (
      <Badge tone="warning">
        <Clock className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        <span>URL attached</span>
      </Badge>
    );
  }
  return <Badge tone="neutral">Self-reported</Badge>;
}
