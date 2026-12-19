import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  ActionPlanDto,
  EvidenceDto,
  ReadinessAssessmentDto,
} from '@internship-os/shared-types';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { AppShell } from '../components/layout/Layout';
import { ActionItemRow } from '../components/action-plan/ActionItemRow';
import { ReadinessSummaryPanel } from '../components/readiness/ReadinessSummaryPanel';
import { SkillGapRow } from '../components/readiness/SkillGapRow';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';

export function DashboardPage() {
  const { profile } = useAuth();
  const [assessment, setAssessment] = useState<ReadinessAssessmentDto | null>(null);
  const [evidence, setEvidence] = useState<EvidenceDto[]>([]);
  const [plan, setPlan] = useState<ActionPlanDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [assessments, evList, currentPlan] = await Promise.all([
        api.listAssessments(),
        api.listEvidence(),
        api.getCurrentActionPlan(),
      ]);
      setAssessment(assessments[0] ?? null);
      setEvidence(evList);
      setPlan(currentPlan);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleRunAssessment = async () => {
    setRunning(true);
    setError(null);
    try {
      const fresh = await api.runAssessment();
      setAssessment(fresh);
      const freshPlan = await api.generateActionPlan(fresh.id);
      setPlan(freshPlan);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Assessment calculation failed.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-medium text-ink-primary">
              Readiness overview
            </h1>
            <p className="mt-1 font-body text-sm text-ink-secondary">
              {profile?.targetRole
                ? `Target role: ${profile.targetRole.name} (${profile.targetRole.currentFrameworkVersion})`
                : 'Select a target role in Profile to run your first assessment.'}
            </p>
          </div>
          {!profile?.targetRole ? (
            <Link to="/onboarding">
              <Button variant="accent">Choose target role</Button>
            </Link>
          ) : null}
        </div>

        {error ? <ErrorState message={error} onRetry={load} /> : null}

        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
        ) : !assessment ? (
          <EmptyState
            title="No readiness assessment yet"
            message={
              evidence.length === 0
                ? 'Add a project, repository, hackathon, or certificate to start building your readiness profile.'
                : `You have ${evidence.length} evidence item(s) ready. Run a deterministic assessment to calculate your score and skill gaps.`
            }
            actionLabel={
              evidence.length === 0
                ? 'Add your first evidence'
                : running
                  ? 'Running assessment...'
                  : 'Run readiness assessment'
            }
            onAction={
              evidence.length === 0
                ? () => {
                    window.location.assign('/app/evidence');
                  }
                : handleRunAssessment
            }
          />
        ) : (
          <>
            <ReadinessSummaryPanel
              assessment={assessment}
              action={
                <Button variant="accent" onClick={handleRunAssessment} disabled={running}>
                  {running ? 'Calculating...' : 'Run new assessment'}
                </Button>
              }
            />

            {assessment.excludedEvidence.length > 0 ? (
              <div
                role="status"
                className="rounded-md border border-status-warning-border bg-status-warning-bg p-4 text-sm text-status-warning-text"
              >
                {assessment.excludedEvidence.length} evidence item(s) required re-answering under
                the active question set and were excluded from this run.
              </div>
            ) : null}

            <section>
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-ui text-lg font-semibold text-ink-primary">Skill breakdown</h2>
                <Link to="/app/evidence" className="text-sm font-ui text-accent hover:underline">
                  Manage evidence
                </Link>
              </div>
              <Panel variant="raised" className="mt-3 p-0 overflow-hidden">
                {assessment.skills.map((skill) => (
                  <SkillGapRow key={skill.id} skill={skill} />
                ))}
              </Panel>
            </section>

            {plan && plan.items.length > 0 ? (
              <section>
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-ui text-lg font-semibold text-ink-primary">
                    Top priority actions
                  </h2>
                  <Link
                    to="/app/action-plan"
                    className="text-sm font-ui text-accent hover:underline"
                  >
                    Open full plan
                  </Link>
                </div>
                <Panel variant="raised" className="mt-3 p-0 overflow-hidden">
                  {plan.items
                    .filter((i) => i.status === 'OPEN')
                    .slice(0, 3)
                    .map((item) => (
                      <ActionItemRow key={item.id} item={item} readOnly />
                    ))}
                </Panel>
              </section>
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}
