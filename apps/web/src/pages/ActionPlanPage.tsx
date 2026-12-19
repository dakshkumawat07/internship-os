import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { ActionItemStatus, ActionPlanDto } from '@internship-os/shared-types';
import { api, ApiClientError } from '../lib/api';
import { AppShell } from '../components/layout/Layout';
import { ActionItemRow } from '../components/action-plan/ActionItemRow';
import { Button } from '../components/ui/Button';
import { Panel } from '../components/ui/Panel';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';

export function ActionPlanPage() {
  const [plan, setPlan] = useState<ActionPlanDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showDismissed, setShowDismissed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setPlan(await api.getCurrentActionPlan());
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load action plan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleGenerate = async () => {
    setBusy(true);
    setError(null);
    try {
      setPlan(await api.generateActionPlan());
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Run a readiness assessment first to generate a plan.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (itemId: string, status: ActionItemStatus) => {
    if (!plan) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api.updateActionItemStatus(plan.id, itemId, status);
      setPlan(updated);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not update action item.');
    } finally {
      setBusy(false);
    }
  };

  const activeItems = plan?.items.filter((i) => i.status !== 'DISMISSED') ?? [];
  const dismissedItems = plan?.items.filter((i) => i.status === 'DISMISSED') ?? [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-medium text-ink-primary">Action plan</h1>
            <p className="mt-1 font-body text-sm text-ink-secondary">
              Prioritized next actions ranked by skill gap, role weight, and CORE gate overrides.
            </p>
          </div>
          <Button variant="accent" onClick={handleGenerate} disabled={busy}>
            {busy ? 'Updating...' : 'Regenerate from latest assessment'}
          </Button>
        </div>

        {error ? <ErrorState message={error} onRetry={load} /> : null}

        {loading ? (
          <Skeleton className="h-72 w-full" />
        ) : !plan || plan.items.length === 0 ? (
          <EmptyState
            title="No action plan generated yet"
            message="Run a readiness assessment, then generate a prioritized action plan targeting your highest-value gaps."
            actionLabel="Generate action plan"
            onAction={handleGenerate}
          />
        ) : (
          <>
            <div className="flex flex-wrap gap-6 text-sm font-ui text-ink-secondary">
              <span>
                Completed:{' '}
                <span className="ios-numeric text-ink-primary">
                  {plan.completedItems} / {plan.totalItems}
                </span>
              </span>
              {plan.roleName ? <span>Role: {plan.roleName}</span> : null}
            </div>

            <Panel variant="raised" className="p-0 overflow-hidden">
              {activeItems.map((item) => (
                <ActionItemRow
                  key={item.id}
                  item={item}
                  disabled={busy}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </Panel>

            {dismissedItems.length > 0 ? (
              <div className="rounded-md border border-border-default bg-surface">
                <button
                  type="button"
                  onClick={() => setShowDismissed((prev) => !prev)}
                  className="flex min-h-[44px] w-full items-center justify-between px-4 py-3 text-left text-sm font-ui font-medium text-ink-secondary hover:bg-surface-sunken"
                  aria-expanded={showDismissed}
                >
                  <span>Dismissed items ({dismissedItems.length})</span>
                  {showDismissed ? (
                    <ChevronDown className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </button>
                {showDismissed ? (
                  <div className="border-t border-border-default">
                    {dismissedItems.map((item) => (
                      <ActionItemRow
                        key={item.id}
                        item={item}
                        disabled={busy}
                        onStatusChange={handleStatusChange}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </div>
    </AppShell>
  );
}
