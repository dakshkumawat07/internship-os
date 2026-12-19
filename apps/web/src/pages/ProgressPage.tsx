import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { ProgressSummaryDto } from '@internship-os/shared-types';
import { api, ApiClientError } from '../lib/api';
import { formatDateShort, formatScore } from '../lib/format';
import { AppShell } from '../components/layout/Layout';
import { ScoreTrendChart } from '../components/progress/ScoreTrendChart';
import { TierBadge } from '../components/ui/Badge';
import { Panel } from '../components/ui/Panel';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';

export function ProgressPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ProgressSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await api.getProgress());
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load progress history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <AppShell>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-3xl font-medium text-ink-primary">Progress history</h1>
          <p className="mt-1 font-body text-sm text-ink-secondary">
            Every readiness assessment is an immutable snapshot recording its evaluation date,
            scoring config version, and role framework version.
          </p>
        </div>

        {error ? <ErrorState message={error} onRetry={load} /> : null}

        {loading ? (
          <Skeleton className="h-72 w-full" />
        ) : !data || data.history.length === 0 ? (
          <EmptyState
            title="No assessment history yet"
            message="Run your first readiness assessment from the dashboard to start tracking progress over time."
            actionLabel="Go to dashboard"
            onAction={() => navigate('/app')}
          />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Panel>
                <p className="text-xs font-ui text-ink-muted">Latest score</p>
                <p className="ios-numeric mt-1 text-2xl text-ink-primary">
                  {formatScore(data.latestScore, 0)}
                </p>
              </Panel>
              <Panel>
                <p className="text-xs font-ui text-ink-muted">Score delta</p>
                <p className="ios-numeric mt-1 text-2xl text-status-success">
                  {data.scoreDelta !== null
                    ? `${data.scoreDelta >= 0 ? '+' : ''}${formatScore(data.scoreDelta, 1)}`
                    : '—'}
                </p>
              </Panel>
              <Panel>
                <p className="text-xs font-ui text-ink-muted">Total assessments</p>
                <p className="ios-numeric mt-1 text-2xl text-ink-primary">
                  {data.totalAssessments}
                </p>
              </Panel>
              <Panel>
                <p className="text-xs font-ui text-ink-muted">Unique artifacts</p>
                <p className="ios-numeric mt-1 text-2xl text-ink-primary">{data.totalArtifacts}</p>
              </Panel>
            </div>

            <Panel variant="raised" className="space-y-6">
              <ScoreTrendChart history={data.history} />

              <div className="overflow-x-auto border-t border-border-default pt-4">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border-default text-ink-secondary">
                      <th className="py-2 pr-4 font-ui font-medium">Evaluation date</th>
                      <th className="py-2 pr-4 font-ui font-medium">Role</th>
                      <th className="py-2 pr-4 font-ui font-medium">Versions</th>
                      <th className="py-2 pr-4 font-ui font-medium">Tier</th>
                      <th className="py-2 text-right font-ui font-medium">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-default">
                    {data.history.map((pt) => (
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
          </>
        )}
      </div>
    </AppShell>
  );
}
