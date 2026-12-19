import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { SealGlyph } from '../seal/Seal2D';
import { Button } from '../ui/Button';
import { ScrollProgressBar } from '../ui/ScrollReveal';
import { ThemeToggle } from '../ui/ThemeToggle';
import { useAuth } from '../../lib/auth-context';

export function TopNav({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isDark = variant === 'dark';

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    [
      'inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm font-ui font-medium transition-colors duration-150',
      isActive
        ? 'border-accent'
        : 'border-transparent hover:border-border-strong',
      isDark ? 'text-ink-on-dark' : 'text-ink-primary',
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
    <header
      className={[
        'sticky top-0 z-40 transition-all duration-300 relative',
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
          className="inline-flex min-h-[44px] items-center gap-2.5 font-display text-lg font-medium tracking-tight"
        >
          <SealGlyph dark={isDark} />
          <span>InternshipOS</span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-4 lg:gap-6 md:flex">
          {links.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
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

        {/* Mobile controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle onDarkHeader={isDark} />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-sm"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {/* Mobile slide-in panel */}
      {mobileOpen ? (
        <div
          className={[
            'border-t px-5 py-4 md:hidden',
            isDark
              ? 'border-ink-secondary bg-page-dark text-ink-on-dark'
              : 'border-border-default bg-surface text-ink-primary',
          ].join(' ')}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {links.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={navLinkClass}
              >
                {item.label}
              </NavLink>
            ))}
            <div className="mt-2 pt-2 border-t border-border-default">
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
      ) : null}
      <ScrollProgressBar />
    </header>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen ios-glass-ambient text-ink-primary">
      <TopNav variant="light" />
      <main className="mx-auto max-w-container px-5 py-8 sm:px-8 lg:px-16">{children}</main>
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
          <Link to="/demo" className="min-h-[44px] inline-flex items-center hover:text-accent">
            Public demo
          </Link>
          <Link to="/signup" className="min-h-[44px] inline-flex items-center hover:text-accent">
            Create account
          </Link>
          <Link to="/login" className="min-h-[44px] inline-flex items-center hover:text-accent">
            Log in
          </Link>
        </div>
      </div>
    </footer>
  );
}
