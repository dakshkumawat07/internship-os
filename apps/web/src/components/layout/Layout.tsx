import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Search } from 'lucide-react';
import { SealGlyph } from '../seal/Seal2D';
import { Button } from '../ui/Button';
import { CommandPalette } from '../ui/CommandPalette';
import { ScrollProgressBar } from '../ui/ScrollReveal';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useAuth } from '../../lib/auth-context';

const ROUTE_LABELS: Record<string, string> = {
  '/app': 'Dashboard',
  '/app/evidence': 'Evidence',
  '/app/action-plan': 'Action Plan',
  '/app/progress': 'Progress',
  '/app/profile': 'Profile',
  '/onboarding': 'Onboarding',
};

export function TopNav({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const lastScrollY = useRef(0);

  // 12. Hide-on-Scroll Bar with requestAnimationFrame + passive listener
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const y = window.scrollY;
        setScrolled(y > 8);
        if (!mobileOpen && y > 120 && y > lastScrollY.current + 6) {
          setHiddenOnScroll(true);
        } else if (y < lastScrollY.current - 6 || y <= 80) {
          setHiddenOnScroll(false);
        }
        lastScrollY.current = y;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [mobileOpen]);

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Close mobile bottom sheet on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const isDark = variant === 'dark';

  // 2. Bubble Tab Bar active pill + 13. Dock Magnify hover
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'ios-dock-item inline-flex min-h-[38px] items-center rounded-full px-3.5 text-sm font-ui font-medium transition-all duration-200',
      isActive
        ? isDark
          ? 'bg-accent/20 text-ink-on-dark border border-accent/60'
          : 'bg-accent/15 text-ink-primary border border-accent/50'
        : isDark
          ? 'text-ink-on-dark-muted hover:text-ink-on-dark hover:bg-white/10 border border-transparent'
          : 'text-ink-secondary hover:text-ink-primary hover:bg-surface-sunken/70 border border-transparent',
    ].join(' ');

  const links = user
    ? [
        { to: '/app', label: 'Dashboard', end: true },
        { to: '/app/evidence', label: 'Evidence', end: false },
        { to: '/app/action-plan', label: 'Action Plan', end: false },
        { to: '/app/progress', label: 'Progress', end: false },
        { to: '/app/profile', label: 'Profile', end: false },
      ]
    : [
        { to: '/demo', label: 'Demo', end: false },
        { to: '/login', label: 'Log in', end: false },
      ];

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <>
      <header
        className={[
          'sticky top-0 z-40 transition-all duration-300 relative',
          hiddenOnScroll ? 'ios-header-hidden' : '',
          isDark
            ? scrolled
              ? 'ios-liquid-glass-dark text-ink-on-dark border-x-0 border-t-0 rounded-none'
              : 'bg-page-dark text-ink-on-dark border-b border-transparent'
            : scrolled
              ? 'ios-liquid-glass text-ink-primary border-x-0 border-t-0 rounded-none'
              : 'bg-page-bg text-ink-primary border-b border-transparent',
        ].join(' ')}
      >
        <div className="mx-auto flex max-w-container items-center justify-between gap-4 px-5 py-2 sm:px-8 lg:px-16">
          <Link
            to={user ? '/app' : '/'}
            className="ios-dock-item inline-flex min-h-[44px] items-center gap-2.5 font-display text-lg font-medium tracking-tight"
          >
            <SealGlyph dark={isDark} />
            <span>InternshipOS</span>
          </Link>

          {/* Desktop Bubble Tab Bar */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-2 lg:gap-3 md:flex">
            {links.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}

            {/* 10. Command Palette trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command palette"
              className={[
                'ios-dock-item hidden lg:inline-flex h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-ui transition-colors',
                isDark
                  ? 'border-ink-on-dark-muted/35 text-ink-on-dark-muted hover:border-accent hover:text-ink-on-dark'
                  : 'border-border-strong bg-surface-raised/60 text-ink-muted hover:border-accent hover:text-ink-primary',
              ].join(' ')}
            >
              <Search className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              <kbd className="ios-numeric text-[11px]">Ctrl K</kbd>
            </button>

            <ThemeToggle onDarkHeader={isDark} />
            {user ? (
              <Button variant={isDark ? 'secondary' : 'ghost'} size="sm" onClick={handleLogout}>
                Log out
              </Button>
            ) : (
              <Link to="/signup">
                <Button variant="accent" size="sm">
                  Create account
                </Button>
              </Link>
            )}
          </nav>

          {/* Mobile controls: ThemeToggle + 1. Hamburger-to-X */}
          <div className="flex items-center gap-2 md:hidden">
            <ThemeToggle onDarkHeader={isDark} />
            <button
              type="button"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-sm"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
            >
              <span className="sr-only">{mobileOpen ? 'Close menu' : 'Open menu'}</span>
              <span
                aria-hidden="true"
                className={[
                  'ios-hamburger-line absolute h-[2px] w-5 rounded-full bg-current',
                  mobileOpen ? 'translate-y-0 rotate-45' : '-translate-y-[6px]',
                ].join(' ')}
              />
              <span
                aria-hidden="true"
                className={[
                  'ios-hamburger-line absolute h-[2px] w-5 rounded-full bg-current',
                  mobileOpen ? 'opacity-0 scale-x-50' : 'opacity-100',
                ].join(' ')}
              />
              <span
                aria-hidden="true"
                className={[
                  'ios-hamburger-line absolute h-[2px] w-5 rounded-full bg-current',
                  mobileOpen ? 'translate-y-0 -rotate-45' : 'translate-y-[6px]',
                ].join(' ')}
              />
            </button>
          </div>
        </div>
        <ScrollProgressBar />
      </header>

      {/* 7. Mobile Bottom Sheet Menu with 5. Cascade Dropdown items */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end bg-primary/55 backdrop-blur-sm md:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="ios-bottom-sheet ios-liquid-glass w-full rounded-t-lg px-5 pb-8 pt-3 shadow-float"
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border-strong" aria-hidden="true" />
            <nav className="flex flex-col gap-1.5">
              {links.map((item, idx) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className={({ isActive }) =>
                    [
                      'ios-cascade-item flex min-h-[48px] items-center justify-between rounded-sm px-4 text-base font-ui font-medium',
                      isActive
                        ? 'bg-accent/15 text-ink-primary border border-accent/40'
                        : 'text-ink-primary hover:bg-surface-sunken/70',
                    ].join(' ')
                  }
                >
                  <span>{item.label}</span>
                  <ChevronRight className="h-4 w-4 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                </NavLink>
              ))}
              <div
                className="ios-cascade-item mt-3 border-t border-border-default pt-3 flex flex-col gap-2"
                style={{ animationDelay: `${links.length * 45}ms` }}
              >
                {user ? (
                  <Button variant="secondary" className="w-full" onClick={handleLogout}>
                    Log out
                  </Button>
                ) : (
                  <Link to="/signup" onClick={() => setMobileOpen(false)} className="block">
                    <Button variant="accent" className="w-full">
                      Create account
                    </Button>
                  </Link>
                )}
              </div>
            </nav>
          </div>
        </div>
      ) : null}

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}

/**
 * 6. Breadcrumb Expand bar for authenticated app pages.
 */
function BreadcrumbBar() {
  const { pathname } = useLocation();
  const current = ROUTE_LABELS[pathname];
  if (!current || pathname === '/app') return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex items-center gap-1.5 text-xs font-ui text-ink-muted">
      <Link to="/app" className="transition-colors hover:text-accent">
        Dashboard
      </Link>
      <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
      <span className="ios-cascade-item font-medium text-ink-primary">{current}</span>
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen ios-glass-ambient text-ink-primary">
      <TopNav variant="light" />
      <main className="mx-auto max-w-container px-5 py-8 sm:px-8 lg:px-16">
        <BreadcrumbBar />
        {children}
      </main>
    </div>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-border-default bg-surface text-ink-secondary">
      <div className="mx-auto flex max-w-container flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-16">
        <div className="flex items-center gap-2.5">
          <SealGlyph />
          <div>
            <p className="font-display text-base font-medium text-ink-primary">InternshipOS</p>
            <p className="text-xs text-ink-muted">
              Deterministic evidence-based readiness estimates for self-improvement.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm font-ui">
          <Link to="/demo" className="ios-dock-item min-h-[44px] inline-flex items-center hover:text-accent">
            Public demo
          </Link>
          <Link to="/signup" className="ios-dock-item min-h-[44px] inline-flex items-center hover:text-accent">
            Create account
          </Link>
          <Link to="/login" className="ios-dock-item min-h-[44px] inline-flex items-center hover:text-accent">
            Log in
          </Link>
        </div>
      </div>
    </footer>
  );
}
