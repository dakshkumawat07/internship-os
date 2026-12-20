import React, { useEffect, useState } from 'react';

export interface RailSection {
  id: string;
  label: string;
}

/**
 * 17. Side Rail Marker + 15. Worm Pagination indicator.
 * Tracks visible sections via IntersectionObserver with zero scroll-event layout thrashing.
 */
export function SideRailMarker({ sections }: { sections: ReadonlyArray<RailSection> }) {
  const [activeId, setActiveId] = useState(sections[0]?.id ?? '');

  useEffect(() => {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') return;
    const elements = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -45% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  const activeIndex = Math.max(
    0,
    sections.findIndex((s) => s.id === activeId)
  );

  return (
    <nav
      aria-label="Page sections"
      className="fixed left-4 top-1/2 z-30 hidden -translate-y-1/2 xl:flex flex-col items-start gap-2.5"
    >
      {/* 15. Worm Pagination vertical track */}
      <div className="relative flex flex-col gap-3 pl-4">
        <span
          aria-hidden="true"
          className="absolute left-[5px] top-1 bottom-1 w-[2px] rounded-full bg-border-default/80"
        />
        <span
          aria-hidden="true"
          className="absolute left-[4px] w-[4px] rounded-full bg-accent transition-all duration-300"
          style={{
            top: `${activeIndex * 28 + 4}px`,
            height: '18px',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
        {sections.map((section, idx) => {
          const isActive = idx === activeIndex;
          return (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth' });
              }}
              className={[
                'ios-dock-item flex h-[16px] items-center text-[11px] font-ui transition-colors duration-200',
                isActive
                  ? 'font-semibold text-accent'
                  : 'text-ink-muted hover:text-ink-primary',
              ].join(' ')}
            >
              {section.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}
