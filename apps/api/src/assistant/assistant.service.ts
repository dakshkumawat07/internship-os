import { env } from '../config/env';

export interface AssistantChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantContext {
  pagePath?: string;
  targetRole?: string;
  overallScore?: number;
  readinessTier?: string;
}

export interface AssistantReply {
  reply: string;
  mode: 'live' | 'fallback';
  model: string;
  notice?: string;
}

/**
 * Narrow AIAssistant interface (ARCHITECTURE.md §6, ADR-014).
 * Purely advisory — never reads or writes scoring formulas, PracticalDepth,
 * Quality, EvidenceScore, or SkillScore fields directly.
 */
export interface AIAssistant {
  isConfigured(): boolean;
  chat(messages: AssistantChatMessage[], context?: AssistantContext): Promise<AssistantReply>;
}

const SYSTEM_PROMPT = [
  'You are Assay, the concise, practical AI assistant inside InternshipOS.',
  'InternshipOS helps 1st-3rd year college students measure internship readiness from demonstrated evidence (projects, GitHub repositories, hackathons, certificates, coursework).',
  'Core locked rules you must always explain accurately:',
  '- Claimed skill != demonstrated skill.',
  '- EvidenceScore = (0.6 * PracticalDepth + 0.4 * Quality) * RecencyMultiplier (0.5 to 1.0, decays after 12 months).',
  '- Duplicate links consolidate under one ArtifactKey (ArtifactScore = max(EvidenceScore)).',
  '- Practical weights: P1=1.00, P2=0.10, P3=0.05, P4+=0.02, 50% support threshold relative to P1.',
  '- Certificates are capped at 40 standalone, or 5 alongside practical work.',
  '- CORE gate: if any CORE skill < 40, overall tier cannot exceed Needs Work.',
  '- Tiers: 0-39 Early Stage, 40-69 Needs Work, 70-84 Close, 85-100 Ready.',
  '- You are strictly advisory and never change or override scores.',
  'Give clear, concrete, actionable engineering advice in 2-5 concise sentences or short bullet points. No fluff.',
].join('\n');

function buildFallbackReply(lastUserMessage: string, context?: AssistantContext): string {
  const q = lastUserMessage.toLowerCase();

  if (q.includes('score') || q.includes('formula') || q.includes('calculate') || q.includes('depth')) {
    return (
      'InternshipOS scores each evidence item deterministically with `EvidenceScore = (0.6 × PracticalDepth + 0.4 × Quality) × RecencyMultiplier` (0.5–1.0). ' +
      'Multiple links to the same project consolidate under one ArtifactKey (`max` score only — no double-counting), and certificates are capped at 40 standalone or 5 with practical work.'
    );
  }

  if (q.includes('core') || q.includes('gate') || q.includes('tier')) {
    return (
      'The four readiness tiers are **Early Stage** (0–39), **Needs Work** (40–69), **Close** (70–84), and **Ready** (85–100). ' +
      'If any **CORE** skill scores below 40, the CORE gate caps your overall tier at **Needs Work** until you add practical evidence demonstrating that skill.'
    );
  }

  if (q.includes('gap') || q.includes('action') || q.includes('next') || q.includes('improve') || q.includes('project')) {
    const roleHint = context?.targetRole ? ` for **${context.targetRole}**` : '';
    return (
      `To raise your readiness${roleHint} fastest:\n` +
      '• Clear any **CORE** skill below 40 with a deployed, runnable project.\n' +
      '• Add automated tests, input validation, and clear README docs to boost `Quality`.\n' +
      '• Ship a second independent project scoring at least 50% of your strongest artifact to earn supporting credit.'
    );
  }

  if (q.includes('certificate') || q.includes('course')) {
    return (
      'Certificates and coursework prove learning exposure, not equivalent practical depth. ' +
      'They are capped at **40** when standalone and **5** when paired with practical work. If a certificate matches a capstone project, link it via `corroboratesArtifactId` to strengthen confidence without double-counting.'
    );
  }

  if (q.includes('evidence') || q.includes('github') || q.includes('repo')) {
    return (
      'Submit factual details for each project, repository, hackathon, or certificate in **Evidence**. ' +
      'Include a clean repository or demo URL — the server normalizes URLs deterministically to prevent duplicate credit and assigns verification status automatically.'
    );
  }

  return (
    'I can help explain InternshipOS scoring rules, prioritize skill gaps, suggest practical project ideas, or help you document evidence clearly. ' +
    'Ask me things like *"How is my EvidenceScore calculated?"*, *"What should I build next?"*, or *"Why are certificates capped?"*.'
  );
}

class FreeAIAssistant implements AIAssistant {
  isConfigured(): boolean {
    return Boolean(env.FREEAI_API_KEY && env.FREEAI_API_KEY.trim().length > 0);
  }

  async chat(messages: AssistantChatMessage[], context?: AssistantContext): Promise<AssistantReply> {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';

    if (!this.isConfigured()) {
      return {
        reply: buildFallbackReply(lastUser, context),
        mode: 'fallback',
        model: env.FREEAI_MODEL,
        notice: 'Set FREEAI_API_KEY on the API service to enable live FreeAI completions.',
      };
    }

    const contextSummary = [
      context?.pagePath ? `Current route: ${context.pagePath}` : '',
      context?.targetRole ? `Target role: ${context.targetRole}` : '',
      typeof context?.overallScore === 'number' ? `Current score: ${context.overallScore}/100` : '',
      context?.readinessTier ? `Current tier: ${context.readinessTier}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const systemContent = contextSummary
      ? `${SYSTEM_PROMPT}\n\nStudent context: ${contextSummary}`
      : SYSTEM_PROMPT;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      const baseUrl = env.FREEAI_BASE_URL.replace(/\/+$/, '');
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.FREEAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: env.FREEAI_MODEL,
          messages: [
            { role: 'system', content: systemContent },
            ...messages.slice(-10).map((m) => ({ role: m.role, content: m.content })),
          ],
          max_tokens: 500,
          temperature: 0.4,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        return {
          reply: buildFallbackReply(lastUser, context),
          mode: 'fallback',
          model: env.FREEAI_MODEL,
          notice: `Upstream AI provider returned HTTP ${response.status}; showing built-in guide.`,
        };
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string | null } }>;
      };
      const content = data.choices?.[0]?.message?.content?.trim();
      if (!content) {
        return {
          reply: buildFallbackReply(lastUser, context),
          mode: 'fallback',
          model: env.FREEAI_MODEL,
        };
      }

      return {
        reply: content,
        mode: 'live',
        model: env.FREEAI_MODEL,
      };
    } catch {
      return {
        reply: buildFallbackReply(lastUser, context),
        mode: 'fallback',
        model: env.FREEAI_MODEL,
        notice: 'Live AI request timed out or failed; showing built-in guide.',
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export const aiAssistant: AIAssistant = new FreeAIAssistant();
