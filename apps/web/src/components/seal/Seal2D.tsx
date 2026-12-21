import React from 'react';

interface Seal2DProps {
  score: number;
  size?: number;
  coreGateTriggered?: boolean;
  dark?: boolean;
  label?: string;
}

/**
 * 2D static/SVG struck verification medallion (DESIGN_SYSTEM.md §15).
 * Always accompanied by real readable score + tier text outside this graphic.
 */
export function Seal2D({
  score,
  size = 160,
  coreGateTriggered = false,
  dark = false,
  label,
}: Seal2DProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const progress = clamped / 100;
  const cx = 80;
  const cy = 80;
  const ringRadius = 60;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = circumference * (1 - progress);
  const gradId = `ios-seal-brass-${dark ? 'dark' : 'light'}-${Math.round(clamped)}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 160 160"
      role="img"
      aria-label={label ?? `Readiness seal at ${Math.round(clamped)} out of 100${coreGateTriggered ? ', core gate triggered' : ''}`}
      className="shrink-0 select-none"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9C7A44" />
          <stop offset="52%" stopColor="#B5651D" />
          <stop offset="100%" stopColor="#8C6E54" />
        </linearGradient>
      </defs>

      {/* Outer matte disc */}
      <circle
        cx={cx}
        cy={cy}
        r={72}
        fill={dark ? '#2A2723' : 'var(--ios-bg-surface)'}
        stroke={dark ? '#4A453D' : 'var(--ios-border-strong)'}
        strokeWidth="1.5"
      />

      {/* Recessed assay ring */}
      <circle
        cx={cx}
        cy={cy}
        r={ringRadius}
        fill="none"
        stroke={dark ? '#3A3630' : 'var(--ios-border-default)'}
        strokeWidth="8"
      />

      {/* Struck impression arc */}
      <circle
        cx={cx}
        cy={cy}
        r={ringRadius}
        fill="none"
        stroke={`url(#${gradId})`}
        strokeWidth="8"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        strokeLinecap="butt"
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{
          transition: 'stroke-dashoffset 500ms cubic-bezier(0.2, 0.8, 0.2, 1)',
        }}
      />

      {/* Inner coined bevel */}
      <circle
        cx={cx}
        cy={cy}
        r={46}
        fill={dark ? '#22201D' : 'var(--ios-bg-surface-raised)'}
        stroke={coreGateTriggered ? 'var(--ios-color-error)' : dark ? '#6E6558' : 'var(--ios-border-strong)'}
        strokeWidth={coreGateTriggered ? '2' : '1.25'}
        strokeDasharray={coreGateTriggered ? '6 4' : undefined}
      />

      {/* Subtle calibration ticks */}
      {[0, 90, 180, 270].map((deg) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const x1 = cx + Math.cos(rad) * 48;
        const y1 = cy + Math.sin(rad) * 48;
        const x2 = cx + Math.cos(rad) * 53;
        const y2 = cy + Math.sin(rad) * 53;
        return (
          <line
            key={deg}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={dark ? '#B7AC97' : '#6E6558'}
            strokeWidth="1.25"
          />
        );
      })}

      {/* Struck geometric mark in center (fractured if CORE gate triggered) */}
      {coreGateTriggered ? (
        <g stroke="#9C3B2E" strokeWidth="2.5" strokeLinecap="square" fill="none">
          <line x1="65" y1="65" x2="95" y2="95" />
          <line x1="95" y1="65" x2="65" y2="95" />
        </g>
      ) : (
        <g>
          <polygon
            points="80,54 102,80 80,106 58,80"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="2.2"
            opacity={0.35 + 0.65 * progress}
          />
          <polygon
            points="80,66 91,80 80,94 69,80"
            fill={`url(#${gradId})`}
            opacity={0.25 + 0.75 * progress}
          />
        </g>
      )}
    </svg>
  );
}

/**
 * Compact per-skill mini seal indicator (DESIGN_SYSTEM.md §17).
 */
export function MiniSeal({ score, isCoreGateTrigger = false }: { score: number; isCoreGateTrigger?: boolean }) {
  const clamped = Math.max(0, Math.min(100, score));
  const r = 10;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - clamped / 100);
  return (
    <svg width={26} height={26} viewBox="0 0 26 26" aria-hidden="true" className="shrink-0">
      <circle cx={13} cy={13} r={r} fill="none" stroke="#D7CFBC" strokeWidth="3" />
      <circle
        cx={13}
        cy={13}
        r={r}
        fill="none"
        stroke={isCoreGateTrigger ? '#9C3B2E' : clamped >= 85 ? '#3F6B52' : '#B5651D'}
        strokeWidth="3"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform="rotate(-90 13 13)"
      />
    </svg>
  );
}

/**
 * Brand logo glyph for top navigation.
 */
export function SealGlyph({ dark = false }: { dark?: boolean }) {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <circle
        cx="12"
        cy="12"
        r="10"
        fill={dark ? '#22201D' : 'var(--ios-bg-surface-raised)'}
        stroke={dark ? '#9C7A44' : 'var(--ios-color-primary)'}
        strokeWidth="1.5"
      />
      <polygon points="12,6 17,12 12,18 7,12" fill="none" stroke="#B5651D" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2" fill="#9C7A44" />
    </svg>
  );
}
