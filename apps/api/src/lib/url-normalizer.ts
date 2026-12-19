import { badRequest } from './errors';

export interface NormalizedRepoInfo {
  normalizedValue: string;
  repoOwner: string | null;
  repoName: string | null;
  cleanUrl: string;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

/**
 * Validates that a user-supplied URL uses http or https.
 */
export function parseSafeHttpUrl(rawUrl: string, fieldName: string): URL {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw badRequest('VALIDATION_ERROR', `${fieldName} must not be empty.`, {
      [fieldName]: ['URL must not be empty.'],
    });
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw badRequest('VALIDATION_ERROR', `${fieldName} must be a valid URL.`, {
      [fieldName]: ['Must be a valid http or https URL.'],
    });
  }

  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    throw badRequest('VALIDATION_ERROR', `${fieldName} must use http or https.`, {
      [fieldName]: ['Only http and https URLs are allowed.'],
    });
  }

  return parsed;
}

/**
 * Deterministically canonicalizes a Git/GitHub repository URL for ArtifactKey deduplication.
 *
 * Examples that collapse to the same key:
 * - https://github.com/Alice/My-Repo
 * - https://www.github.com/alice/my-repo.git/
 * - http://github.com/alice/my-repo?tab=readme#top
 * -> "github.com/alice/my-repo"
 */
export function normalizeRepositoryUrl(rawUrl: string): NormalizedRepoInfo {
  const parsed = parseSafeHttpUrl(rawUrl, 'sourceUrl');

  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
  let pathname = parsed.pathname.toLowerCase();

  // Strip trailing slashes and .git suffix
  pathname = pathname.replace(/\/+$/, '');
  pathname = pathname.replace(/\.git$/i, '');
  pathname = pathname.replace(/\/+$/, '');

  // Collapse repeated slashes
  pathname = pathname.replace(/\/{2,}/g, '/');

  // For GitHub/GitLab/Bitbucket URLs, strip deep sub-paths like /tree/main/... or /blob/...
  const segments = pathname.split('/').filter(Boolean);
  let repoOwner: string | null = null;
  let repoName: string | null = null;
  let canonicalPath = pathname;

  if (
    (hostname === 'github.com' || hostname === 'gitlab.com' || hostname === 'bitbucket.org') &&
    segments.length >= 2
  ) {
    repoOwner = segments[0];
    repoName = segments[1].replace(/\.git$/i, '');
    canonicalPath = `/${repoOwner}/${repoName}`;
  } else if (segments.length >= 2) {
    repoOwner = segments[segments.length - 2];
    repoName = segments[segments.length - 1];
  }

  const normalizedValue = `${hostname}${canonicalPath}`.trim();
  if (!normalizedValue) {
    throw badRequest('VALIDATION_ERROR', 'Repository URL could not be normalized.', {
      sourceUrl: ['Provide a valid repository URL.'],
    });
  }

  return {
    normalizedValue,
    repoOwner,
    repoName,
    cleanUrl: `https://${normalizedValue}`,
  };
}

/**
 * Deterministically canonicalizes a live project/demo URL for ArtifactKey deduplication.
 * Strips protocol, www., default ports, query string, hash fragment, and trailing slash.
 */
export function normalizeDemoUrl(rawUrl: string): string {
  const parsed = parseSafeHttpUrl(rawUrl, 'demoUrl');
  const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '');
  const port =
    parsed.port &&
    !((parsed.protocol === 'http:' && parsed.port === '80') ||
      (parsed.protocol === 'https:' && parsed.port === '443'))
      ? `:${parsed.port}`
      : '';
  let pathname = parsed.pathname.toLowerCase().replace(/\/{2,}/g, '/').replace(/\/+$/, '');
  if (pathname === '/') {
    pathname = '';
  }

  const normalized = `${hostname}${port}${pathname}`.trim();
  if (!normalized) {
    throw badRequest('VALIDATION_ERROR', 'Demo URL could not be normalized.', {
      demoUrl: ['Provide a valid project demo URL.'],
    });
  }
  return normalized;
}

/**
 * Determines whether a URL points at a known code repository host or looks like a git repo.
 */
export function isLikelyRepositoryUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (
      host === 'github.com' ||
      host === 'gitlab.com' ||
      host === 'bitbucket.org' ||
      host === 'codeberg.org'
    ) {
      return parsed.pathname.split('/').filter(Boolean).length >= 2;
    }
    return parsed.pathname.toLowerCase().endsWith('.git');
  } catch {
    return false;
  }
}
