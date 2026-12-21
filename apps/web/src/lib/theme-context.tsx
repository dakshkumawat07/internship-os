import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'ios-theme';

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: (origin?: { x: number; y: number }) => void;
  setTheme: (next: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function resolveInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage access issues
  }
  if (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

/**
 * Spawns silky falling liquid color droplets matching the incoming theme.
 * Pure DOM + GPU-composited transform/opacity, auto-cleaned after animation completes.
 */
function spawnColorDrops(nextTheme: Theme, originX: number, originY: number) {
  if (typeof document === 'undefined') return;
  const color = nextTheme === 'dark' ? '#171512' : '#EDE7DC';
  const rimColor = nextTheme === 'dark' ? 'rgba(207, 122, 50, 0.55)' : 'rgba(181, 101, 29, 0.45)';

  const dropConfigs = [
    { offsetX: -180, width: 16, height: 24, duration: 760, delay: 0, drift: -26 },
    { offsetX: -95, width: 22, height: 34, duration: 840, delay: 35, drift: -12 },
    { offsetX: -28, width: 14, height: 22, duration: 700, delay: 20, drift: -6 },
    { offsetX: 0, width: 26, height: 38, duration: 880, delay: 0, drift: 4 },
    { offsetX: 38, width: 18, height: 28, duration: 790, delay: 45, drift: 14 },
    { offsetX: 112, width: 20, height: 30, duration: 860, delay: 15, drift: 22 },
    { offsetX: 195, width: 14, height: 22, duration: 740, delay: 55, drift: 30 },
  ];

  const vw = window.innerWidth;
  const spreadFactor = vw < 640 ? 0.55 : 1.35;

  const created: HTMLElement[] = [];
  for (const cfg of dropConfigs) {
    const el = document.createElement('div');
    el.className = 'ios-theme-drop';
    const left = Math.max(8, Math.min(vw - 28, originX + cfg.offsetX * spreadFactor));
    el.style.left = `${left}px`;
    el.style.top = `${Math.max(-16, originY - 24)}px`;
    el.style.width = `${cfg.width}px`;
    el.style.height = `${cfg.height}px`;
    el.style.background = `radial-gradient(circle at 35% 28%, ${rimColor}, ${color} 68%)`;
    el.style.animationDelay = `${cfg.delay}ms`;
    el.style.setProperty('--drop-duration', `${cfg.duration}ms`);
    el.style.setProperty('--drop-drift', `${cfg.drift}px`);
    document.body.appendChild(el);
    created.push(el);
  }

  window.setTimeout(() => {
    for (const el of created) el.remove();
  }, 1100);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(resolveInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(
    (origin?: { x: number; y: number }) => {
      const nextTheme: Theme = theme === 'dark' ? 'light' : 'dark';
      const prefersReduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced || typeof document === 'undefined') {
        setThemeState(nextTheme);
        return;
      }

      const x = origin?.x ?? window.innerWidth - 48;
      const y = origin?.y ?? 28;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      spawnColorDrops(nextTheme, x, y);

      const docWithVT = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (typeof docWithVT.startViewTransition === 'function') {
        const transition = docWithVT.startViewTransition(() => {
          document.documentElement.setAttribute('data-theme', nextTheme);
          setThemeState(nextTheme);
        });

        transition.ready
          .then(() => {
            document.documentElement.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 720,
                easing: 'cubic-bezier(0.32, 0.72, 0, 1)',
                pseudoElement: '::view-transition-new(root)',
              }
            );
          })
          .catch(() => {});
        return;
      }

      // Smooth GPU clip-path ripple fallback for browsers without View Transitions API
      const ripple = document.createElement('div');
      ripple.className = 'ios-theme-ripple';
      ripple.style.backgroundColor = nextTheme === 'dark' ? '#171512' : '#EDE7DC';
      ripple.style.clipPath = `circle(0px at ${x}px ${y}px)`;
      document.body.appendChild(ripple);

      window.requestAnimationFrame(() => {
        ripple.style.clipPath = `circle(${endRadius}px at ${x}px ${y}px)`;
      });

      window.setTimeout(() => {
        setThemeState(nextTheme);
        ripple.style.opacity = '0';
        window.setTimeout(() => ripple.remove(), 340);
      }, 420);
    },
    [theme]
  );

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
