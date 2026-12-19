import React from 'react';

interface PanelProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'raised' | 'sunken' | 'dark' | 'glass' | 'glass-dark';
  grain?: boolean;
  sheen?: boolean;
}

const variantClasses: Record<NonNullable<PanelProps['variant']>, string> = {
  default: 'bg-surface border border-border-default text-ink-primary',
  raised: 'ios-liquid-glass text-ink-primary',
  sunken: 'bg-surface-sunken border border-border-default shadow-emboss-inset text-ink-primary',
  dark: 'bg-page-dark border border-primary text-ink-on-dark',
  glass: 'ios-liquid-glass text-ink-primary',
  'glass-dark': 'ios-liquid-glass-dark text-ink-on-dark',
};

export function Panel({
  variant = 'default',
  grain = true,
  sheen = false,
  className = '',
  ...props
}: PanelProps) {
  return (
    <div
      className={[
        'rounded-md p-4 sm:p-6 transition-transform duration-300',
        variantClasses[variant],
        grain && variant !== 'dark' && variant !== 'glass-dark' ? 'ios-paper-grain' : '',
        sheen ? 'ios-liquid-sheen' : '',
        className,
      ].join(' ')}
      {...props}
    />
  );
}
