import React from 'react';
import {
  Award,
  BookOpen,
  Code2,
  ExternalLink,
  FolderGit2,
  Layers,
  Trash2,
  Trophy,
} from 'lucide-react';
import type { EvidenceDto, EvidenceType } from '@internship-os/shared-types';
import { formatDateShort, formatEvidenceTypeLabel, formatScore } from '../../lib/format';
import { Badge, VerificationBadge } from '../ui/Badge';

function TypeGlyph({ type }: { type: EvidenceType }) {
  switch (type) {
    case 'PROJECT':
      return <Layers className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} aria-hidden="true" />;
    case 'GITHUB_REPOSITORY':
      return <FolderGit2 className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} aria-hidden="true" />;
    case 'HACKATHON':
      return <Trophy className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} aria-hidden="true" />;
    case 'CERTIFICATE':
      return <Award className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} aria-hidden="true" />;
    case 'COURSEWORK':
      return <BookOpen className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} aria-hidden="true" />;
    default:
      return <Code2 className="h-4 w-4 text-ink-secondary" strokeWidth={1.5} aria-hidden="true" />;
  }
}

export function EvidenceToken({
  evidence,
  onDelete,
  readOnly = false,
}: {
  evidence: EvidenceDto;
  onDelete?: (evidenceId: string) => void;
  readOnly?: boolean;
}) {
  const firstSkill = evidence.skills[0];
  const depthPreview = firstSkill?.derivedPreview?.practicalDepth;
  const qualityPreview = firstSkill?.derivedPreview?.quality;
  const canonicalKey = evidence.artifactKeys[0]?.normalizedValue;

  return (
    <article className="flex h-full flex-col rounded-md border border-border-default bg-surface p-5 ios-paper-grain transition-colors duration-150 hover:border-border-strong">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-ui font-medium text-ink-secondary">
          <TypeGlyph type={evidence.type} />
          <span>{formatEvidenceTypeLabel(evidence.type)}</span>
        </div>
        <VerificationBadge status={evidence.verificationStatus} />
      </div>

      <h3 className="mt-3 font-ui text-base font-semibold text-ink-primary">{evidence.title}</h3>

      {evidence.description ? (
        <p className="mt-1.5 font-body text-sm text-ink-secondary line-clamp-3">
          {evidence.description}
        </p>
      ) : null}

      {evidence.hackathonDetail?.contributionDescription ? (
        <p className="mt-2 rounded-sm border border-border-default bg-surface-raised px-2.5 py-1.5 text-xs text-ink-secondary">
          <span className="font-medium text-ink-primary">Contribution:</span>{' '}
          {evidence.hackathonDetail.contributionDescription}
        </p>
      ) : null}

      {canonicalKey ? (
        <p className="mt-2 truncate font-mono text-xs text-ink-muted" title={canonicalKey}>
          Key: {canonicalKey}
        </p>
      ) : null}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {evidence.skills.map((s) => (
          <Badge key={s.id} tone="neutral">
            {s.skillName}
          </Badge>
        ))}
      </div>

      {/* Numeric rubric readout in IBM Plex Mono */}
      <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-border-default pt-3 text-left">
        <div>
          <dt className="text-xs text-ink-muted">Depth</dt>
          <dd className="ios-numeric text-sm text-ink-primary">
            {evidence.category === 'PRACTICAL' ? formatScore(depthPreview) : 'N/A'}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Quality</dt>
          <dd className="ios-numeric text-sm text-ink-primary">{formatScore(qualityPreview)}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-muted">Activity</dt>
          <dd className="ios-numeric text-xs text-ink-primary leading-5">
            {formatDateShort(evidence.activityDate)}
          </dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-2 pt-3">
        <div className="flex items-center gap-3 text-xs font-ui">
          {evidence.sourceUrl ? (
            <a
              href={evidence.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1 text-accent hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Source</span>
            </a>
          ) : null}
          {evidence.demoUrl ? (
            <a
              href={evidence.demoUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[36px] items-center gap-1 text-accent hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Demo</span>
            </a>
          ) : null}
        </div>
        {!readOnly && onDelete ? (
          <button
            type="button"
            onClick={() => onDelete(evidence.id)}
            aria-label={`Remove ${evidence.title}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-ink-muted hover:bg-status-error-bg hover:text-status-error"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </article>
  );
}
