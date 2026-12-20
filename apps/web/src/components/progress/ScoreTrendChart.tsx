import React, { memo } from 'react';
import type { ProgressHistoryPointDto } from '@internship-os/shared-types';
import { formatDateShort, formatScore } from '../../lib/format';

export const ScoreTrendChart = memo(function ScoreTrendChart({ history }: { history: ProgressHistoryPointDto[] }) {
  if (history.length === 0) return null;

  const width = 640;
  const height = 220;
  const padLeft = 40;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 36;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xFor = (idx: number) =>
    history.length === 1 ? padLeft + plotW / 2 : padLeft + (idx / (history.length - 1)) * plotW;
  const yFor = (score: number) => padTop + ((100 - Math.max(0, Math.min(100, score))) / 100) * plotH;

  const polyline = history.map((pt, i) => `${xFor(i)},${yFor(pt.overallScore)}`).join(' ');

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full min-w-[320px]"
        role="img"
        aria-label="Readiness score trend over time"
      >
        {/* Reference horizontal guide lines */}
        {[0, 40, 70, 85, 100].map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={tick === 40 || tick === 85 ? 'var(--ios-border-strong)' : 'var(--ios-border-default)'}
                strokeDasharray={tick === 40 || tick === 85 ? '4 4' : undefined}
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fill="var(--ios-text-muted)"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Connecting line */}
        {history.length > 1 ? (
          <polyline
            fill="none"
            stroke="var(--ios-color-accent)"
            strokeWidth="2.5"
            points={polyline}
          />
        ) : null}

        {/* Data points */}
        {history.map((pt, idx) => {
          const x = xFor(idx);
          const y = yFor(pt.overallScore);
          return (
            <g key={pt.assessmentId}>
              <circle
                cx={x}
                cy={y}
                r="5.5"
                fill={pt.coreGateTriggered ? 'var(--ios-color-error)' : 'var(--ios-color-primary)'}
                stroke="var(--ios-bg-surface-raised)"
                strokeWidth="2"
              />
              <text
                x={x}
                y={y - 11}
                textAnchor="middle"
                fill="var(--ios-text-primary)"
                fontSize="11"
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatScore(pt.overallScore, 0)}
              </text>
              <text
                x={x}
                y={height - 10}
                textAnchor="middle"
                fill="var(--ios-text-muted)"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
              >
                {formatDateShort(pt.evaluationDate)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
});
