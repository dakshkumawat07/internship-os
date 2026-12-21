import React, { useEffect, useState } from 'react';
import type { EvidenceDto, SkillDto } from '@internship-os/shared-types';
import { api, ApiClientError } from '../lib/api';
import { AppShell } from '../components/layout/Layout';
import { EvidenceFormModal } from '../components/evidence/EvidenceFormModal';
import { EvidenceToken } from '../components/evidence/EvidenceToken';
import { Button } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/States';

export function EvidencePage() {
  const [evidence, setEvidence] = useState<EvidenceDto[]>([]);
  const [skills, setSkills] = useState<SkillDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'PRACTICAL' | 'LEARNING'>('ALL');

  const filteredEvidence =
    filter === 'ALL' ? evidence : evidence.filter((item) => item.category === filter);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [evList, skillList] = await Promise.all([api.listEvidence(), api.getSkills()]);
      setEvidence(evList);
      setSkills(skillList);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to load evidence library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async (evidenceId: string) => {
    const confirmed = window.confirm(
      'Remove this evidence record from future assessments? Historical snapshots remain intact.'
    );
    if (!confirmed) return;

    try {
      await api.deleteEvidence(evidenceId);
      setEvidence((prev) => prev.filter((item) => item.id !== evidenceId));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not remove evidence.');
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-medium text-ink-primary">
              Evidence library
            </h1>
            <p className="mt-1 font-body text-sm text-ink-secondary">
              Submit factual records of your work. Duplicate repository or demo URLs consolidate
              under one artifact automatically.
            </p>
          </div>
          <Button variant="accent" onClick={() => setModalOpen(true)}>
            Add evidence
          </Button>
        </div>

        {error ? <ErrorState message={error} onRetry={load} /> : null}

        {/* 19. Swipe Tabs for category filtering */}
        {!loading && evidence.length > 0 ? (
          <div
            role="tablist"
            aria-label="Filter evidence by category"
            className="ios-chip-scroller inline-flex border-b border-border-default pb-2"
          >
            {(['ALL', 'PRACTICAL', 'LEARNING'] as const).map((tab) => {
              const active = filter === tab;
              const label =
                tab === 'ALL'
                  ? `All (${evidence.length})`
                  : tab === 'PRACTICAL'
                    ? `Practical (${evidence.filter((e) => e.category === 'PRACTICAL').length})`
                    : `Learning (${evidence.filter((e) => e.category === 'LEARNING').length})`;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab)}
                  className={[
                    'ios-dock-item shrink-0 rounded-full px-4 py-1.5 text-sm font-ui font-medium transition-all duration-200',
                    active
                      ? 'border border-accent/60 bg-accent/15 text-ink-primary'
                      : 'border border-transparent text-ink-muted hover:text-ink-primary',
                  ].join(' ')}
                >
                  {label}
                </button>
              );
            })}
          </div>
        ) : null}

        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-56 w-full" />
            <Skeleton className="h-56 w-full" />
          </div>
        ) : evidence.length === 0 ? (
          <EmptyState
            title="No evidence yet"
            message="Add a project, repository, hackathon, or certificate to start building your readiness profile."
            actionLabel="Add evidence"
            onAction={() => setModalOpen(true)}
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvidence.map((ev) => (
              <EvidenceToken key={ev.id} evidence={ev} onDelete={handleDelete} />
            ))}
          </div>
        )}
      </div>

      <EvidenceFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        skills={skills}
        existingEvidence={evidence}
        onCreated={(created) => setEvidence((prev) => [created, ...prev])}
      />
    </AppShell>
  );
}
