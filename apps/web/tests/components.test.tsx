import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { ReadinessSummaryPanel } from '../src/components/readiness/ReadinessSummaryPanel';
import { SkillGapRow } from '../src/components/readiness/SkillGapRow';
import { AIAssistantWidget } from '../src/components/assistant/AIAssistantWidget';
import { LandingPage } from '../src/pages/LandingPage';
import { AuthProvider } from '../src/lib/auth-context';
import { ThemeProvider } from '../src/lib/theme-context';
import type { ReadinessAssessmentDto } from '@internship-os/shared-types';

const sampleAssessment: ReadinessAssessmentDto = {
  id: 'a-1',
  roleId: 'backend-intern',
  roleSlug: 'backend-intern',
  roleName: 'Backend Developer Intern',
  evaluationDate: '2026-12-01T00:00:00.000Z',
  scoringConfigVersion: 'v1',
  frameworkVersion: 'mvp-1',
  overallScore: 68,
  readinessTier: 'NEEDS_WORK',
  coreGateTriggered: true,
  coreGateSkillIds: ['db-sql'],
  coreGateSkillNames: ['Database Systems & SQL'],
  createdAt: '2026-12-01T00:00:00.000Z',
  skills: [
    {
      id: 'sa-1',
      skillId: 'db-sql',
      skillSlug: 'db-sql',
      skillName: 'Database Systems & SQL',
      importance: 'CORE',
      weight: 4,
      confidence: 'LOW',
      skillScore: 32,
      practicalArtifactCount: 0,
      certificateCount: 1,
      targetScore: 85,
      gap: 53,
      priorityScore: 412,
      isCoreGateTrigger: true,
      recommendation: 'Build a hands-on PostgreSQL project to clear the readiness gate.',
      evidence: [],
    },
  ],
  excludedEvidence: [],
};

describe('InternshipOS critical components', () => {
  it('renders ReadinessSummaryPanel with real-text score, tier, and CORE gate alert', () => {
    render(<ReadinessSummaryPanel assessment={sampleAssessment} />);

    expect(screen.getByText('68')).toBeInTheDocument();
    expect(screen.getByText('Needs Work')).toBeInTheDocument();
    expect(screen.getByText('CORE readiness gate triggered')).toBeInTheDocument();
    expect(screen.getByText(/Database Systems & SQL/)).toBeInTheDocument();
    expect(screen.getByText('v1')).toBeInTheDocument();
    expect(screen.getByText('mvp-1')).toBeInTheDocument();
  });

  it('renders SkillGapRow with CORE badge, confidence label, and score', () => {
    render(<SkillGapRow skill={sampleAssessment.skills[0]} />);

    expect(screen.getByText('Database Systems & SQL')).toBeInTheDocument();
    expect(screen.getByText('CORE')).toBeInTheDocument();
    expect(screen.getByText('Gate below 40')).toBeInTheDocument();
    expect(screen.getByText('Low')).toBeInTheDocument();
    expect(screen.getByText('32')).toBeInTheDocument();
  });

  it('renders LandingPage with differentiator and recruiter demo entry', () => {
    render(
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    expect(
      screen.getByText('A claimed skill is not the same as demonstrated skill.')
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Explore recruiter demo' })).toBeInTheDocument();
  });

  it('toggles dark mode and updates document data-theme attribute', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <AuthProvider>
          <MemoryRouter>
            <LandingPage />
          </MemoryRouter>
        </AuthProvider>
      </ThemeProvider>
    );

    const toggle = screen.getAllByRole('button', { name: /Switch to (dark|light) mode/ })[0];
    const before = document.documentElement.getAttribute('data-theme');
    await user.click(toggle);
    await waitFor(() => {
      const after = document.documentElement.getAttribute('data-theme');
      expect(after).not.toBe(before);
      expect(['light', 'dark']).toContain(after);
    });
  });

  it('opens and closes the animated Assay AI assistant panel', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <MemoryRouter>
          <AIAssistantWidget />
        </MemoryRouter>
      </AuthProvider>
    );

    const openBtn = screen.getByRole('button', { name: 'Open Assay AI assistant' });
    await user.click(openBtn);
    expect(screen.getByLabelText('Assay AI assistant')).toBeInTheDocument();
    expect(screen.getByText('How is my EvidenceScore calculated?')).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Close AI assistant' })[0]);
    expect(screen.queryByLabelText('Assay AI assistant')).not.toBeInTheDocument();
  });
});
