import React, { memo } from 'react';
import type { SkillAssessmentDto } from '@internship-os/shared-types';
import { formatConfidenceLabel, formatScore } from '../../lib/format';
import { MiniSeal } from '../seal/Seal2D';
import { Badge, ImportanceBadge } from '../ui/Badge';

export const SkillGapRow = memo(function SkillGapRow({ skill }: { skill: SkillAssessmentDto }) {
  const isCore = skill.importance === 'CORE';

  return (
    <div
      className={[
        'border-b border-border-default px-4 py-4 last:border-b-0 transition-colors duration-150 hover:bg-surface-sunken/50',
        isCore ? 'bg-surface-raised/60 border-l-2 border-l-primary' : '',
      ].join(' ')}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <MiniSeal score={skill.skillScore} isCoreGateTrigger={skill.isCoreGateTrigger} />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-ui text-sm font-semibold text-ink-primary">
                {skill.skillName}
              </span>
              <ImportanceBadge importance={skill.importance} />
              {skill.isCoreGateTrigger ? <Badge tone="error">Gate below 40</Badge> : null}
            </div>
            {skill.explanation ? (
              <p className="mt-1 font-body text-sm text-ink-secondary">{skill.explanation}</p>
            ) : skill.recommendation ? (
              <p className="mt-1 font-body text-sm text-ink-secondary">{skill.recommendation}</p>
            ) : null}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-5 pl-9 sm:pl-0">
          <div className="text-left sm:text-right">
            <p className="text-xs text-ink-muted">Confidence</p>
            <p className="font-ui text-xs font-medium text-ink-secondary">
              {formatConfidenceLabel(skill.confidence)}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs text-ink-muted">Target</p>
            <p className="ios-numeric text-sm text-ink-secondary">{skill.targetScore}</p>
          </div>
          <div className="text-left sm:text-right min-w-[56px]">
            <p className="text-xs text-ink-muted">Score</p>
            <p className="ios-numeric text-lg text-ink-primary">
              {formatScore(skill.skillScore, 0)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
});
