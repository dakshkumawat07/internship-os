import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { ReadinessAssessmentDto } from '@internship-os/shared-types';
import { formatDateShort, formatScore } from '../../lib/format';
import { Seal2D } from '../seal/Seal2D';
import { TierBadge } from '../ui/Badge';
import { Panel } from '../ui/Panel';

export function ReadinessSummaryPanel({
  assessment,
  action,
}: {
  assessment: ReadinessAssessmentDto;
  action?: React.ReactNode;
}) {
  return (
    <Panel variant="raised" className="p-6 sm:p-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
          <Seal2D
            score={assessment.overallScore}
            size={148}
            coreGateTriggered={assessment.coreGateTriggered}
          />
          <div>
            <p className="text-sm font-ui font-medium text-ink-secondary">
              {assessment.roleName}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-3">
              <span className="ios-numeric text-5xl text-ink-primary">
                {formatScore(assessment.overallScore, 0)}
              </span>
              <span className="ios-numeric text-lg text-ink-muted">/ 100</span>
              <TierBadge tier={assessment.readinessTier} />
            </div>
            <p className="mt-2 font-body text-sm text-ink-secondary max-w-lg">
              Evidence-based readiness estimate for self-improvement. Calculated deterministically
              under scoring config <span className="ios-numeric">{assessment.scoringConfigVersion}</span>{' '}
              and framework <span className="ios-numeric">{assessment.frameworkVersion}</span> on{' '}
              <span className="ios-numeric">{formatDateShort(assessment.evaluationDate)}</span>.
            </p>
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      {assessment.coreGateTriggered ? (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-md border border-status-error-border bg-status-error-bg p-4"
        >
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-status-error"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <div>
            <p className="font-ui text-sm font-semibold text-status-error">
              CORE readiness gate triggered
            </p>
            <p className="mt-1 font-body text-sm text-ink-primary">
              Overall tier cannot exceed Needs Work because the following CORE skill(s) scored below
              40: {assessment.coreGateSkillNames.join(', ')}.
            </p>
          </div>
        </div>
      ) : null}
    </Panel>
  );
}
