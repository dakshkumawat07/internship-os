import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../lib/theme-context';

export function ThemeToggle({ onDarkHeader = false }: { onDarkHeader?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={[
        'group inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border transition-all duration-200',
        onDarkHeader
          ? 'border-ink-on-dark-muted/40 bg-transparent text-ink-on-dark hover:border-accent hover:bg-white/10'
          : 'border-border-strong bg-surface-raised/60 text-ink-primary hover:border-accent hover:bg-surface-sunken',
      ].join(' ')}
    >
      <span className="transition-transform duration-300 group-hover:rotate-12">
        {isDark ? (
          <Sun className="h-[18px] w-[18px] text-accent" strokeWidth={1.6} aria-hidden="true" />
        ) : (
          <Moon className="h-[18px] w-[18px]" strokeWidth={1.6} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
