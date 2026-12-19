import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { DemoPayloadDto } from '@internship-os/shared-types';
import { api, ApiClientError } from '../lib/api';
import { formatDateShort, formatScore } from '../lib/format';
import { ActionItemRow } from '../components/action-plan/ActionItemRow';
import { EvidenceToken } from '../components/evidence/EvidenceToken';
import { MarketingFooter, TopNav } from '../components/layout/Layout';
import { ScoreTrendChart } from '../components/progress/ScoreTrendChart';
import { ReadinessSummaryPanel } from '../components/readiness/ReadinessSummaryPanel';
import { SkillGapRow } from '../components/readiness/SkillGapRow';
import { Badge, TierBadge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { ScrollReveal } from '../components/ui/ScrollReveal';
import { ErrorState, Skeleton } from '../components/ui/States';

export function DemoPage() {
  const [data, setData] = useState<DemoPayloadDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = await api.getDemo();
      setData(payload);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to load the public demo right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="min-h-screen ios-glass-ambient text-ink-primary">
      <TopNav variant="light" />
      <main className="mx-auto max-w-container px-5 py-8 sm:px-8 lg:px-16 space-y-8">
        <div className="flex flex-col gap-4 border-b border-border-default pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge tone="accent">Read-only recruiter demo</Badge>
            <h1 className="mt-3 font-display text-3xl font-medium text-ink-primary sm:text-4xl">
              {data ? data.profile.fullName : 'Sample student portfolio'}
            </h1>
            {data ? (
              <p className="mt-2 max-w-narrow font-body text-base text-ink-secondary">
                {data.profile.institution}, Class of{' '}
                <span className="ios-numeric text-sm">{data.profile.graduationYear}</span>.{' '}
                {data.profile.bio}
              </p>
            ) : null}
          </div>
          <Link to="/signup" className="shrink-0">
            <Button variant="accent">Build your own profile</Button>
          </Link>
        </div>

        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : data ? (
          <>
            <ScrollReveal side="up">
              <ReadinessSummaryPanel assessment={data.latestAssessment} />
            </ScrollReveal>

            {/* Summary KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <ScrollReveal side="left" delayMs={0}>
                <Panel variant="glass" sheen>
                  <p className="text-xs font-ui text-ink-muted">Evidence records</p>
                  <p className="ios-numeric mt-1 text-2xl text-ink-primary">
                    {data.progress.totalEvidence}
                  </p>
                </Panel>
              </ScrollReveal>
              <ScrollReveal side="left" delayMs={70}>
                <Panel variant="glass" sheen>
                  <p className="text-xs font-ui text-ink-muted">Unique artifacts</p>
                  <p className="ios-numeric mt-1 text-2xl text-ink-primary">
                    {data.progress.totalArtifacts}
                  </p>
                </Panel>
              </ScrollReveal>
              <ScrollReveal side="right" delayMs={140}>
                <Panel variant="glass" sheen>
                  <p className="text-xs font-ui text-ink-muted">Score change</p>
                  <p className="ios-numeric mt-1 text-2xl text-status-success">
                    {data.progress.scoreDelta !== null
                      ? `${data.progress.scoreDelta >= 0 ? '+' : ''}${formatScore(data.progress.scoreDelta, 1)}`
                      : '—'}
                  </p>
                </Panel>
              </ScrollReveal>
              <ScrollReveal side="right" delayMs={210}>
                <Panel variant="glass" sheen>
                  <p className="text-xs font-ui text-ink-muted">Action items done</p>
                  <p className="ios-numeric mt-1 text-2xl text-ink-primary">
                    {data.progress.activePlanCompleted} / {data.progress.activePlanTotal}
                  </p>
                </Panel>
              </ScrollReveal>
            </div>

            {/* Skill breakdown */}
            <ScrollReveal side="left">
              <section>
                <h2 className="font-display text-2xl font-medium text-ink-primary">
                  Skill breakdown and priority gaps
                </h2>
                <p className="mt-1 font-body text-sm text-ink-secondary">
                  Sorted by priority score. Notice how duplicate repository links consolidate once per
                  underlying artifact while raising confidence.
                </p>
                <Panel variant="raised" className="mt-4 p-0 overflow-hidden">
                  {data.latestAssessment.skills.map((skill) => (
                    <SkillGapRow key={skill.id} skill={skill} />
                  ))}
                </Panel>
              </section>
            </ScrollReveal>

            {/* Evidence library */}
            <ScrollReveal side="up">
              <section>
                <h2 className="font-display text-2xl font-medium text-ink-primary">
                  Evidence library
                </h2>
                <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {data.evidence.map((ev, idx) => (
                    <ScrollReveal
                      key={ev.id}
                      side={idx % 2 === 0 ? 'left' : 'right'}
                      delayMs={idx * 60}
                    >
                      <EvidenceToken evidence={ev} readOnly />
                    </ScrollReveal>
                  ))}
                </div>
              </section>
            </ScrollReveal>

            {/* Action plan */}
            <ScrollReveal side="right">
              <section>
                <h2 className="font-display text-2xl font-medium text-ink-primary">
                  Prioritized action plan
                </h2>
                <Panel variant="raised" className="mt-4 p-0 overflow-hidden">
                  {data.actionPlan.items.map((item) => (
                    <ActionItemRow key={item.id} item={item} readOnly />
                  ))}
                </Panel>
              </section>
            </ScrollReveal>

            {/* Progress history */}
            <ScrollReveal side="scale">
              <section>
                <h2 className="font-display text-2xl font-medium text-ink-primary">
                  Readiness history
                </h2>
                <Panel variant="raised" className="mt-4 space-y-6">
                  <ScoreTrendChart history={data.progress.history} />
                  <div className="overflow-x-auto border-t border-border-default pt-4">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-border-default text-ink-secondary">
                          <th className="py-2 pr-4 font-ui font-medium">Evaluation date</th>
                          <th className="py-2 pr-4 font-ui font-medium">Role</th>
                          <th className="py-2 pr-4 font-ui font-medium">Config</th>
                          <th className="py-2 pr-4 font-ui font-medium">Tier</th>
                          <th className="py-2 text-right font-ui font-medium">Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-default">
                        {data.progress.history.map((pt) => (
                          <tr key={pt.assessmentId} className="hover:bg-surface-sunken/50">
                            <td className="ios-numeric py-3 pr-4">
                              {formatDateShort(pt.evaluationDate)}
                            </td>
                            <td className="py-3 pr-4">{pt.roleName}</td>
                            <td className="ios-numeric py-3 pr-4 text-xs text-ink-muted">
                              {pt.scoringConfigVersion} / {pt.frameworkVersion}
                            </td>
                            <td className="py-3 pr-4">
                              <TierBadge tier={pt.readinessTier} />
                            </td>
                            <td className="ios-numeric py-3 text-right">
                              {formatScore(pt.overallScore, 0)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Panel>
              </section>
            </ScrollReveal>
          </>
        ) : null}
      </main>
      <MarketingFooter />
    </div>
  );
}
