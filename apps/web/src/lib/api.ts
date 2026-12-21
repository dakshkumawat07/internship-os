import type {
  ActionItemStatus,
  ActionPlanDto,
  ApiErrorBody,
  AuthTokensDto,
  DemoPayloadDto,
  EvidenceDto,
  EvidenceType,
  ProgressSummaryDto,
  ReadinessAssessmentDto,
  RoleDetailDto,
  RubricAnswersV1,
  ScoringConfigPublicDto,
  SkillDto,
  StudentProfileDto,
  UserDto,
} from '@internship-os/shared-types';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1';

const ACCESS_KEY = 'ios_access_token';
const REFRESH_KEY = 'ios_refresh_token';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly fields?: Record<string, string[]>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function getStoredTokens(): { accessToken: string | null; refreshToken: string | null } {
  return {
    accessToken: localStorage.getItem(ACCESS_KEY),
    refreshToken: localStorage.getItem(REFRESH_KEY),
  };
}

export function storeTokens(tokens: AuthTokensDto): void {
  localStorage.setItem(ACCESS_KEY, tokens.accessToken);
  localStorage.setItem(REFRESH_KEY, tokens.refreshToken);
}

export function clearTokens(): void {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

let refreshPromise: Promise<string | null> | null = null;

async function attemptRefresh(): Promise<string | null> {
  const { refreshToken } = getStoredTokens();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) {
          clearTokens();
          return null;
        }
        const data = (await res.json()) as { tokens: AuthTokensDto };
        storeTokens(data.tokens);
        return data.tokens.accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true
): Promise<T> {
  const { accessToken } = getStoredTokens();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) ?? {}),
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retryOn401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/signup')) {
    const newAccess = await attemptRefresh();
    if (newAccess) {
      return request<T>(path, options, false);
    }
  }

  if (!res.ok) {
    let parsed: ApiErrorBody | null = null;
    try {
      parsed = (await res.json()) as ApiErrorBody;
    } catch {
      parsed = null;
    }
    throw new ApiClientError(
      res.status,
      parsed?.error?.code ?? 'REQUEST_FAILED',
      parsed?.error?.message ?? 'The request could not be completed.',
      parsed?.error?.fields
    );
  }

  return (await res.json()) as T;
}

export const api = {
  // Public reference & demo
  getDemo: () => request<DemoPayloadDto>('/demo', {}, false),
  getRoles: () => request<RoleDetailDto[]>('/roles', {}, false),
  getSkills: () => request<SkillDto[]>('/skills', {}, false),
  getScoringConfig: () => request<ScoringConfigPublicDto>('/scoring-config', {}, false),

  // Auth
  signup: (payload: { email: string; password: string; fullName?: string }) =>
    request<{ user: UserDto; profile: StudentProfileDto; tokens: AuthTokensDto }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, false),
  login: (payload: { email: string; password: string }) =>
    request<{ user: UserDto; profile: StudentProfileDto; tokens: AuthTokensDto }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }, false),
  getGoogleAuthConfig: () =>
    request<{ enabled: boolean; clientId: string | null }>('/auth/google/config', {}, false),
  loginWithGoogle: (credential: string) =>
    request<{ user: UserDto; profile: StudentProfileDto; tokens: AuthTokensDto }>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential }),
    }, false),
  logout: () => request<{ success: boolean }>('/auth/logout', { method: 'POST' }, false),
  me: () => request<{ user: UserDto; profile: StudentProfileDto }>('/auth/me'),

  // Profile
  getProfile: () => request<StudentProfileDto>('/profile'),
  updateProfile: (payload: {
    fullName?: string | null;
    graduationYear?: number | null;
    institution?: string | null;
    bio?: string | null;
    targetRoleId?: string | null;
  }) =>
    request<StudentProfileDto>('/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Evidence
  listEvidence: () => request<EvidenceDto[]>('/evidence'),
  createEvidence: (payload: {
    type: EvidenceType;
    title: string;
    description?: string | null;
    activityDate: string;
    sourceUrl?: string | null;
    demoUrl?: string | null;
    declaredArtifactId?: string | null;
    corroboratesArtifactId?: string | null;
    certificateDetail?: {
      issuingOrganization?: string | null;
      courseName?: string | null;
      completionDate?: string | null;
      credentialUrl?: string | null;
    } | null;
    hackathonDetail?: {
      eventName?: string | null;
      organizer?: string | null;
      eventDate?: string | null;
      teamSize?: number | null;
      placement?: string | null;
      contributionDescription?: string | null;
    } | null;
    skills: Array<{ skillId: string; answers: RubricAnswersV1 }>;
  }) =>
    request<EvidenceDto>('/evidence', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateEvidence: (
    evidenceId: string,
    payload: {
      title?: string;
      description?: string | null;
      activityDate?: string;
      sourceUrl?: string | null;
      demoUrl?: string | null;
    }
  ) =>
    request<EvidenceDto>(`/evidence/${evidenceId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteEvidence: (evidenceId: string) =>
    request<{ success: boolean }>(`/evidence/${evidenceId}`, { method: 'DELETE' }),
  attachEvidenceSkill: (evidenceId: string, skillId: string, answers: RubricAnswersV1) =>
    request<EvidenceDto>(`/evidence/${evidenceId}/skills`, {
      method: 'POST',
      body: JSON.stringify({ skillId, answers }),
    }),

  // Assessments
  listAssessments: () => request<ReadinessAssessmentDto[]>('/assessments'),
  getAssessment: (assessmentId: string) =>
    request<ReadinessAssessmentDto>(`/assessments/${assessmentId}`),
  runAssessment: (payload: { roleId?: string; evaluationDate?: string } = {}) =>
    request<ReadinessAssessmentDto>('/assessments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Action plans
  getCurrentActionPlan: () => request<ActionPlanDto | null>('/action-plans/current'),
  generateActionPlan: (assessmentId?: string) =>
    request<ActionPlanDto>('/action-plans', {
      method: 'POST',
      body: JSON.stringify(assessmentId ? { assessmentId } : {}),
    }),
  updateActionItemStatus: (
    actionPlanId: string,
    itemId: string,
    status: ActionItemStatus,
    notes?: string | null
  ) =>
    request<ActionPlanDto>(`/action-plans/${actionPlanId}/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, ...(notes !== undefined ? { notes } : {}) }),
    }),

  // Progress
  getProgress: () => request<ProgressSummaryDto>('/progress'),

  // AI Assistant (advisory only — FreeAI OpenAI-compatible backend boundary)
  getAssistantStatus: () =>
    request<{ provider: string; model: string; configured: boolean }>(
      '/assistant/status',
      {},
      false
    ),
  chatAssistant: (payload: {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    context?: {
      pagePath?: string;
      targetRole?: string;
      overallScore?: number;
      readinessTier?: string;
    };
  }) =>
    request<{
      reply: string;
      mode: 'live' | 'fallback';
      model: string;
      notice?: string;
    }>(
      '/assistant/chat',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      false
    ),
};
