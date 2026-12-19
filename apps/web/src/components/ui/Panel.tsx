import React from 'react';

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'raised' | 'sunken' | 'dark';
  grain?: boolean;
}

const variantClasses: Record<NonNullable<PanelProps['variant']>, string> = {
  default: 'bg-surface border border-border-default text-ink-primary',
  raised: 'bg-surface-raised border border-border-default shadow-emboss-raised text-ink-primary',
  sunken: 'bg-surface-sunken border border-border-default shadow-emboss-inset text-ink-primary',
  dark: 'bg-page-dark border border-primary text-ink-on-dark',
};

export function Panel({
  variant = 'default',
  grain = true,
  className = '',
  ...props
}: PanelProps) {
  return (
    <div
      className={[
        'rounded-md p-4 sm:p-6',
        variantClasses[variant],
        grain && variant !== 'dark' ? 'ios-paper-grain' : '',
        className,
      ].join(' ')}
      {...props}
    />
  );
}
