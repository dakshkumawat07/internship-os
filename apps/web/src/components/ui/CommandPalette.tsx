import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  FolderGit2,
  Home,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  Moon,
  Search,
  Sparkles,
  Sun,
  TrendingUp,
  User,
} from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { useTheme } from '../../lib/theme-context';

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  action: () => void;
}

/**
 * 10. Command Palette (Ctrl/Cmd + K) for instant keyboard navigation and actions.
 */
export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      { id: 'home', label: 'Home', hint: 'Marketing & 3D seal', icon: Home, action: () => navigate('/') },
      { id: 'demo', label: 'Recruiter Demo', hint: 'Read-only live portfolio', icon: Compass, action: () => navigate('/demo') },
    ];

    if (user) {
      base.push(
        { id: 'dashboard', label: 'Dashboard', hint: 'Readiness overview', icon: LayoutDashboard, action: () => navigate('/app') },
        { id: 'evidence', label: 'Evidence Library', hint: 'Projects, repos, certs', icon: FolderGit2, action: () => navigate('/app/evidence') },
        { id: 'action-plan', label: 'Action Plan', hint: 'Prioritized next steps', icon: ListChecks, action: () => navigate('/app/action-plan') },
        { id: 'progress', label: 'Progress History', hint: 'Immutable snapshots', icon: TrendingUp, action: () => navigate('/app/progress') },
        { id: 'profile', label: 'Profile & Target Role', hint: 'Account settings', icon: User, action: () => navigate('/app/profile') }
      );
    } else {
      base.push(
        { id: 'login', label: 'Log in', hint: 'Access your account', icon: User, action: () => navigate('/login') },
        { id: 'signup', label: 'Create account', hint: 'Start assessment', icon: Sparkles, action: () => navigate('/signup') }
      );
    }

    base.push({
      id: 'theme',
      label: theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
      hint: 'Toggle appearance',
      icon: theme === 'dark' ? Sun : Moon,
      action: () => toggleTheme(),
    });

    return base;
  }, [navigate, theme, toggleTheme, user]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) => item.label.toLowerCase().includes(q) || item.hint.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((i) => (filtered.length ? (i - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].action();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, filtered, onClose, open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-primary/55 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ios-palette ios-liquid-glass w-full max-w-lg overflow-hidden rounded-lg shadow-float">
        <div className="flex items-center gap-3 border-b border-border-default px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to a page or action..."
            aria-label="Search commands"
            className="w-full bg-transparent text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
          />
          <kbd className="ios-numeric hidden rounded-sm border border-border-strong px-1.5 py-0.5 text-[11px] text-ink-muted sm:inline">
            Esc
          </kbd>
        </div>

        <ul className="max-h-[320px] overflow-y-auto p-2" role="listbox">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-ink-muted">No matching commands.</li>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const selected = idx === activeIndex;
              return (
                <li key={item.id} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    className={[
                      'ios-cascade-item flex w-full items-center justify-between rounded-sm px-3 py-2.5 text-left text-sm transition-colors',
                      selected
                        ? 'bg-accent/15 text-ink-primary'
                        : 'text-ink-secondary hover:bg-surface-sunken/70',
                    ].join(' ')}
                    style={{ animationDelay: `${idx * 25}ms` }}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        className={`h-4 w-4 ${selected ? 'text-accent ios-icon-bounce' : 'text-ink-muted'}`}
                        strokeWidth={1.6}
                      />
                      <span className="font-ui font-medium">{item.label}</span>
                    </span>
                    <span className="text-xs text-ink-muted">{item.hint}</span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
