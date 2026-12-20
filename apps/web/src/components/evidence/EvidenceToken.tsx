import React, { memo, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Code2,
  Copy,
  ExternalLink,
  FolderGit2,
  Layers,
  MoreVertical,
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

export const EvidenceToken = memo(function EvidenceToken({
  evidence,
  onDelete,
  readOnly = false,
}: {
  evidence: EvidenceDto;
  onDelete?: (evidenceId: string) => void;
  readOnly?: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const firstSkill = evidence.skills[0];
  const depthPreview = firstSkill?.derivedPreview?.practicalDepth;
  const qualityPreview = firstSkill?.derivedPreview?.quality;
  const canonicalKey = evidence.artifactKeys[0]?.normalizedValue;

  useEffect(() => {
    if (!menuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onClickOutside);
    return () => window.removeEventListener('mousedown', onClickOutside);
  }, [menuOpen]);

  const handleCopyKey = () => {
    const value = evidence.sourceUrl ?? canonicalKey ?? evidence.title;
    void navigator.clipboard?.writeText(value);
    setCopied(true);
    window.setTimeout(() => {
      setCopied(false);
      setMenuOpen(false);
    }, 900);
  };

  return (
    <article className="ios-liquid-glass ios-liquid-sheen flex h-full flex-col rounded-md p-5 ios-paper-grain transition-all duration-300 hover:border-border-strong">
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
        {/* 18. Kebab Pop quick-action menu */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={`Actions for ${evidence.title}`}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink-primary"
          >
            <MoreVertical className="h-4 w-4" strokeWidth={1.6} aria-hidden="true" />
          </button>
          {menuOpen ? (
            <div
              role="menu"
              className="ios-kebab-pop ios-liquid-glass absolute bottom-10 right-0 z-20 min-w-[152px] rounded-md p-1 shadow-float"
            >
              <button
                type="button"
                role="menuitem"
                onClick={handleCopyKey}
                className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-xs font-ui text-ink-primary hover:bg-surface-sunken"
              >
                <Copy className="h-3.5 w-3.5 text-ink-muted" strokeWidth={1.6} aria-hidden="true" />
                <span>{copied ? 'Copied!' : 'Copy URL / key'}</span>
              </button>
              {!readOnly && onDelete ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(evidence.id);
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-left text-xs font-ui text-status-error hover:bg-status-error-bg"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
                  <span>Remove</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
});
