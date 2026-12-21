import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../lib/theme-context';

export function ThemeToggle({ onDarkHeader = false }: { onDarkHeader?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    toggleTheme({
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}
      className={[
        'group inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-300 active:scale-90',
        onDarkHeader
          ? 'border-ink-on-dark-muted/35 bg-white/10 text-ink-on-dark hover:border-accent hover:bg-white/15 backdrop-blur-md'
          : 'border-border-strong bg-surface-raised/80 text-ink-primary hover:border-accent hover:bg-surface-sunken shadow-sm backdrop-blur-md',
      ].join(' ')}
    >
      <span className="transition-transform duration-500 ease-out group-hover:rotate-[24deg] group-active:scale-75">
        {isDark ? (
          <Sun className="h-[18px] w-[18px] text-accent" strokeWidth={1.7} aria-hidden="true" />
        ) : (
          <Moon className="h-[18px] w-[18px]" strokeWidth={1.7} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
