import React from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-btn-primary text-ink-on-dark hover:bg-btn-primary-hover active:bg-btn-primary-active active:shadow-emboss-inset border border-primary',
  accent:
    'bg-btn-accent text-ink-on-dark hover:bg-btn-accent-hover active:bg-btn-accent-active active:shadow-emboss-inset border border-accent',
  secondary:
    'bg-transparent text-ink-primary border-[1.5px] border-primary hover:bg-surface-sunken active:shadow-emboss-inset',
  ghost:
    'bg-transparent text-ink-primary hover:bg-surface-sunken active:shadow-emboss-inset border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3 text-sm',
  md: 'min-h-[44px] px-4 text-sm',
  lg: 'min-h-[48px] px-6 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-full font-ui font-medium transition-all duration-200 ease-out active:scale-[0.97] whitespace-nowrap',
        disabled
          ? 'bg-disabled-bg text-disabled-text border border-border-strong cursor-not-allowed'
          : variantClasses[variant],
        sizeClasses[size],
        className,
      ].join(' ')}
      {...props}
    />
  );
}
