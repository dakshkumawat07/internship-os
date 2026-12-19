import type {
  ConfidenceLevel,
  EvidenceType,
  ReadinessTier,
  SkillImportance,
} from '@internship-os/shared-types';

export function formatDateShort(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return 'Unknown';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatScore(value: number | null | undefined, decimals = 0): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toFixed(decimals);
}

export function formatTierLabel(tier: ReadinessTier): string {
  switch (tier) {
    case 'EARLY_STAGE':
      return 'Early Stage';
    case 'NEEDS_WORK':
      return 'Needs Work';
    case 'CLOSE':
      return 'Close';
    case 'READY':
      return 'Ready';
  }
}

export function formatConfidenceLabel(confidence: ConfidenceLevel): string {
  switch (confidence) {
    case 'NONE':
      return 'None';
    case 'LOW':
      return 'Low';
    case 'MEDIUM':
      return 'Medium';
    case 'HIGH':
      return 'High';
  }
}

export function formatImportanceLabel(importance: SkillImportance): string {
  switch (importance) {
    case 'CORE':
      return 'CORE';
    case 'IMPORTANT':
      return 'Important';
    case 'USEFUL':
      return 'Useful';
    case 'OPTIONAL':
      return 'Optional';
  }
}

export function formatEvidenceTypeLabel(type: EvidenceType): string {
  switch (type) {
    case 'PROJECT':
      return 'Project';
    case 'GITHUB_REPOSITORY':
      return 'Repository';
    case 'HACKATHON':
      return 'Hackathon';
    case 'CERTIFICATE':
      return 'Certificate';
    case 'COURSEWORK':
      return 'Coursework';
  }
}
