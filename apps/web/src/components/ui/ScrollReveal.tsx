import React, { useEffect, useRef, useState } from 'react';

export type RevealSide = 'left' | 'right' | 'up' | 'scale';

interface ScrollRevealProps {
  children: React.ReactNode;
  side?: RevealSide;
  delayMs?: number;
  className?: string;
}

/**
 * Side-aware scroll reveal driven by IntersectionObserver.
 * Falls back cleanly to immediate visibility when IntersectionObserver is unavailable
 * (e.g. older browsers or unit-test environments) or prefers-reduced-motion is active.
 */
export function ScrollReveal({
  children,
  side = 'up',
  delayMs = 0,
  className = '',
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (typeof IntersectionObserver === 'undefined') return true;
    if (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -48px 0px',
      }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [visible]);

  return (
    <div
      ref={ref}
      data-side={side}
      data-visible={visible ? 'true' : 'false'}
      style={{ transitionDelay: delayMs ? `${delayMs}ms` : undefined }}
      className={`ios-reveal ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Thin brushed-brass hairline progress indicator tracking page scroll progress.
 */
export function ScrollProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let raf = 0;

    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const scrollable = Math.max(doc.scrollHeight - window.innerHeight, 1);
      const next = Math.min(1, Math.max(0, window.scrollY / scrollable));
      setProgress(next);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="ios-brass-rule pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-left transition-transform duration-75"
      style={{ transform: `scaleX(${progress})` }}
    />
  );
}
