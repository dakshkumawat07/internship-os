import React, { useMemo, useState } from 'react';
import {
  RUBRIC_V1_LEARNING_POINTS,
  RUBRIC_V1_PRACTICAL_POINTS,
} from '@internship-os/config';
import {
  EVIDENCE_TYPE_CATEGORY,
  type ContributionRole,
  type EvidenceDto,
  type EvidenceType,
  type ImplementationScope,
  type LearningCompletionType,
  type LearningRubricAnswersV1,
  type PracticalRubricAnswersV1,
  type SkillDto,
} from '@internship-os/shared-types';
import { api, ApiClientError } from '../../lib/api';
import { Button } from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Field';
import { Modal } from '../ui/States';

interface EvidenceFormModalProps {
  open: boolean;
  onClose: () => void;
  skills: SkillDto[];
  existingEvidence: EvidenceDto[];
  onCreated: (created: EvidenceDto) => void;
}

const DEFAULT_PRACTICAL: PracticalRubricAnswersV1 = {
  implementationScope: 'FEATURE_COMPLETE_APP',
  contributionRole: 'SOLO',
  contributionSummary: '',
  usesPersistentData: false,
  implementsAuthOrSecurity: false,
  handlesAsyncOrExternalApis: false,
  includesAlgorithmsOrCoreLogic: true,
  hasAutomatedTests: false,
  hasDocumentation: true,
  isDeployedOrRunnable: true,
  hasErrorHandlingAndValidation: false,
  hasCodeReviewOrCi: false,
};

const DEFAULT_LEARNING: LearningRubricAnswersV1 = {
  completionType: 'GRADED_COURSEWORK',
  hasAssessmentsOrAssignments: true,
  includesHandsOnExercises: true,
};

export function EvidenceFormModal({
  open,
  onClose,
  skills,
  existingEvidence,
  onCreated,
}: EvidenceFormModalProps) {
  const [type, setType] = useState<EvidenceType>('PROJECT');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [activityDate, setActivityDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sourceUrl, setSourceUrl] = useState('');
  const [demoUrl, setDemoUrl] = useState('');
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [practical, setPractical] = useState<PracticalRubricAnswersV1>(DEFAULT_PRACTICAL);
  const [learning, setLearning] = useState<LearningRubricAnswersV1>(DEFAULT_LEARNING);
  const [corroboratesArtifactId, setCorroboratesArtifactId] = useState('');
  const [issuingOrganization, setIssuingOrganization] = useState('');
  const [hackathonEventName, setHackathonEventName] = useState('');
  const [hackathonTeamSize, setHackathonTeamSize] = useState('1');
  const [hackathonContribution, setHackathonContribution] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const category = EVIDENCE_TYPE_CATEGORY[type];
  const hasUrl = Boolean(sourceUrl.trim() || demoUrl.trim());

  const previewScores = useMemo(() => {
    if (category === 'PRACTICAL') {
      const p = RUBRIC_V1_PRACTICAL_POINTS;
      const depth =
        p.implementationScope[practical.implementationScope] +
        p.contributionRole[practical.contributionRole] +
        (practical.usesPersistentData ? p.complexity.usesPersistentData : 0) +
        (practical.implementsAuthOrSecurity ? p.complexity.implementsAuthOrSecurity : 0) +
        (practical.handlesAsyncOrExternalApis ? p.complexity.handlesAsyncOrExternalApis : 0) +
        (practical.includesAlgorithmsOrCoreLogic ? p.complexity.includesAlgorithmsOrCoreLogic : 0);
      const quality =
        (practical.hasAutomatedTests ? p.quality.hasAutomatedTests : 0) +
        (practical.hasDocumentation ? p.quality.hasDocumentation : 0) +
        (practical.isDeployedOrRunnable ? p.quality.isDeployedOrRunnable : 0) +
        (practical.hasErrorHandlingAndValidation ? p.quality.hasErrorHandlingAndValidation : 0) +
        (practical.hasCodeReviewOrCi ? p.quality.hasCodeReviewOrCi : 0) +
        (hasUrl ? p.quality.hasVerificationUrl : 0);
      return { depth: Math.min(100, depth), quality: Math.min(100, quality) };
    }
    const l = RUBRIC_V1_LEARNING_POINTS;
    const score =
      l.completionType[learning.completionType] +
      (learning.hasAssessmentsOrAssignments ? l.hasAssessmentsOrAssignments : 0) +
      (learning.includesHandsOnExercises ? l.includesHandsOnExercises : 0);
    return { depth: null, quality: Math.min(100, score) };
  }, [category, practical, learning, hasUrl]);

  const practicalArtifacts = useMemo(() => {
    const seen = new Map<string, string>();
    for (const ev of existingEvidence) {
      if (ev.category === 'PRACTICAL' && ev.artifactId && !seen.has(ev.artifactId)) {
        seen.set(ev.artifactId, ev.title);
      }
    }
    return Array.from(seen.entries());
  }, [existingEvidence]);

  const toggleSkill = (id: string) => {
    setSelectedSkillIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetForm = () => {
    setType('PROJECT');
    setTitle('');
    setDescription('');
    setSourceUrl('');
    setDemoUrl('');
    setSelectedSkillIds([]);
    setPractical(DEFAULT_PRACTICAL);
    setLearning(DEFAULT_LEARNING);
    setCorroboratesArtifactId('');
    setIssuingOrganization('');
    setHackathonEventName('');
    setHackathonTeamSize('1');
    setHackathonContribution('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (selectedSkillIds.length === 0) {
      setError('Select at least one skill demonstrated by this evidence.');
      return;
    }

    setSubmitting(true);
    try {
      const answers =
        category === 'PRACTICAL'
          ? {
              ...practical,
              ...(practical.contributionSummary?.trim()
                ? { contributionSummary: practical.contributionSummary.trim() }
                : {}),
            }
          : learning;

      const created = await api.createEvidence({
        type,
        title: title.trim(),
        description: description.trim() || null,
        activityDate,
        sourceUrl: sourceUrl.trim() || null,
        demoUrl: demoUrl.trim() || null,
        corroboratesArtifactId:
          category === 'LEARNING' && corroboratesArtifactId ? corroboratesArtifactId : null,
        certificateDetail:
          category === 'LEARNING'
            ? {
                issuingOrganization: issuingOrganization.trim() || null,
                courseName: title.trim(),
                completionDate: activityDate,
                credentialUrl: sourceUrl.trim() || null,
              }
            : null,
        hackathonDetail:
          type === 'HACKATHON'
            ? {
                eventName: hackathonEventName.trim() || null,
                eventDate: activityDate,
                teamSize: Number.parseInt(hackathonTeamSize, 10) || 1,
                contributionDescription: hackathonContribution.trim() || null,
              }
            : null,
        skills: selectedSkillIds.map((skillId) => ({
          skillId,
          answers,
        })),
      });

      resetForm();
      onCreated(created);
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError('Could not save evidence. Check your connection and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} title="Add evidence" onClose={onClose} maxWidthClass="max-w-3xl">
      <form onSubmit={handleSubmit} className="space-y-5">
        {error ? (
          <div
            role="alert"
            className="rounded-md border border-status-error-border bg-status-error-bg px-4 py-3 text-sm text-status-error"
          >
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="evidence-type"
            label="Evidence type"
            required
            value={type}
            onChange={(e) => setType(e.target.value as EvidenceType)}
          >
            <option value="PROJECT">Project (practical)</option>
            <option value="GITHUB_REPOSITORY">GitHub repository (practical)</option>
            <option value="HACKATHON">Hackathon build (practical)</option>
            <option value="CERTIFICATE">Certificate (learning)</option>
            <option value="COURSEWORK">Coursework (learning)</option>
          </Select>

          <Input
            id="evidence-date"
            label="Activity date"
            type="date"
            required
            value={activityDate}
            onChange={(e) => setActivityDate(e.target.value)}
            helperText="Single recency anchor used by the readiness engine."
          />
        </div>

        <Input
          id="evidence-title"
          label="Title"
          required
          placeholder="e.g. LedgerFlow Personal Finance REST API"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        <Textarea
          id="evidence-description"
          label="Summary"
          placeholder="Briefly describe what you built, what problem it solved, and how it runs."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            id="evidence-source-url"
            label={category === 'LEARNING' ? 'Credential URL' : 'Repository or source URL'}
            type="url"
            placeholder="https://github.com/username/project"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            helperText="Normalized server-side to prevent duplicate credit."
          />
          {category === 'PRACTICAL' ? (
            <Input
              id="evidence-demo-url"
              label="Live demo URL"
              type="url"
              placeholder="https://your-project.example.com"
              value={demoUrl}
              onChange={(e) => setDemoUrl(e.target.value)}
            />
          ) : (
            <Input
              id="evidence-issuer"
              label="Issuing organization"
              placeholder="e.g. Database Engineering Institute"
              value={issuingOrganization}
              onChange={(e) => setIssuingOrganization(e.target.value)}
            />
          )}
        </div>

        {category === 'LEARNING' && practicalArtifacts.length > 0 ? (
          <Select
            id="evidence-corroborates"
            label="Corroborates practical project (optional)"
            value={corroboratesArtifactId}
            onChange={(e) => setCorroboratesArtifactId(e.target.value)}
            helperText="Link a capstone certificate to the project it supports without double-counting technical depth."
          >
            <option value="">None (standalone learning evidence)</option>
            {practicalArtifacts.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
        ) : null}

        {type === 'HACKATHON' ? (
          <div className="grid gap-4 rounded-md border border-border-default bg-surface p-4 sm:grid-cols-2">
            <Input
              id="hack-event"
              label="Event name"
              value={hackathonEventName}
              onChange={(e) => setHackathonEventName(e.target.value)}
            />
            <Input
              id="hack-team-size"
              label="Team size"
              type="number"
              min={1}
              max={50}
              value={hackathonTeamSize}
              onChange={(e) => setHackathonTeamSize(e.target.value)}
            />
            <div className="sm:col-span-2">
              <Textarea
                id="hack-contribution"
                label="Your specific contribution"
                required
                placeholder="Specify the components, schema, endpoints, or tests you personally implemented."
                value={hackathonContribution}
                onChange={(e) => setHackathonContribution(e.target.value)}
              />
            </div>
          </div>
        ) : null}

        {/* Skills selection */}
        <fieldset className="rounded-md border border-border-default bg-surface p-4">
          <legend className="px-1 text-sm font-ui font-medium text-ink-secondary">
            Skills demonstrated <span className="text-status-error">*</span>
          </legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {skills.map((skill) => {
              const checked = selectedSkillIds.includes(skill.id);
              return (
                <label
                  key={skill.id}
                  className={[
                    'flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-sm border px-3 py-2 text-sm',
                    checked
                      ? 'border-accent bg-surface-raised text-ink-primary'
                      : 'border-border-default bg-surface-sunken/50 text-ink-secondary',
                  ].join(' ')}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSkill(skill.id)}
                    className="h-4 w-4 accent-accent"
                  />
                  <span>{skill.name}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Structured factual Rubric v1 */}
        <div className="rounded-md border border-border-default bg-surface p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-default pb-2">
            <div>
              <h3 className="font-ui text-sm font-semibold text-ink-primary">
                Structured assessment facts (Rubric v1)
              </h3>
              <p className="text-xs text-ink-muted">
                Scores are derived deterministically on the server from these factual answers.
              </p>
            </div>
            <div className="ios-numeric text-xs text-ink-secondary">
              {category === 'PRACTICAL'
                ? `Preview: Depth ${previewScores.depth} / Quality ${previewScores.quality}`
                : `Preview: Learning score ${previewScores.quality}`}
            </div>
          </div>

          {category === 'PRACTICAL' ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  id="rubric-scope"
                  label="Implementation scope"
                  value={practical.implementationScope}
                  onChange={(e) =>
                    setPractical((p) => ({
                      ...p,
                      implementationScope: e.target.value as ImplementationScope,
                    }))
                  }
                >
                  <option value="SNIPPET">Code snippet or exercise</option>
                  <option value="SCRIPT_OR_MODULE">Script or standalone module</option>
                  <option value="FEATURE_COMPLETE_APP">Feature-complete application</option>
                  <option value="FULL_PRODUCTION_SYSTEM">Full deployed system</option>
                </Select>
                <Select
                  id="rubric-role"
                  label="Your contribution role"
                  value={practical.contributionRole}
                  onChange={(e) =>
                    setPractical((p) => ({
                      ...p,
                      contributionRole: e.target.value as ContributionRole,
                    }))
                  }
                >
                  <option value="SOLO">Solo author</option>
                  <option value="LEAD_OR_PRIMARY">Lead or primary contributor</option>
                  <option value="MAJOR_CONTRIBUTOR">Major team contributor</option>
                  <option value="MINOR_CONTRIBUTOR">Minor contributor</option>
                </Select>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {(
                  [
                    ['usesPersistentData', 'Uses persistent database or storage'],
                    ['implementsAuthOrSecurity', 'Implements authentication or security controls'],
                    ['handlesAsyncOrExternalApis', 'Handles async workflows or external APIs'],
                    ['includesAlgorithmsOrCoreLogic', 'Includes non-trivial algorithms or core logic'],
                    ['hasAutomatedTests', 'Includes automated tests'],
                    ['hasDocumentation', 'Has README and setup documentation'],
                    ['isDeployedOrRunnable', 'Deployed live or reproducibly runnable'],
                    ['hasErrorHandlingAndValidation', 'Validates inputs and handles errors'],
                    ['hasCodeReviewOrCi', 'Uses pull requests, code review, or CI'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-sm border border-border-default bg-surface-raised px-3 py-2 text-sm text-ink-primary"
                  >
                    <input
                      type="checkbox"
                      checked={practical[key]}
                      onChange={(e) =>
                        setPractical((p) => ({ ...p, [key]: e.target.checked }))
                      }
                      className="h-4 w-4 accent-accent"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <Select
                id="rubric-completion"
                label="Completion format"
                value={learning.completionType}
                onChange={(e) =>
                  setLearning((l) => ({
                    ...l,
                    completionType: e.target.value as LearningCompletionType,
                  }))
                }
              >
                <option value="READING_ONLY">Videos or reading only</option>
                <option value="GRADED_COURSEWORK">Graded coursework</option>
                <option value="EXAM_PASSED">Proctored or graded exam passed</option>
                <option value="CAPSTONE_VERIFIED">Verified capstone project</option>
              </Select>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-sm border border-border-default bg-surface-raised px-3 py-2 text-sm text-ink-primary">
                <input
                  type="checkbox"
                  checked={learning.hasAssessmentsOrAssignments}
                  onChange={(e) =>
                    setLearning((l) => ({ ...l, hasAssessmentsOrAssignments: e.target.checked }))
                  }
                  className="h-4 w-4 accent-accent"
                />
                <span>Completed graded assignments or assessments</span>
              </label>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-sm border border-border-default bg-surface-raised px-3 py-2 text-sm text-ink-primary">
                <input
                  type="checkbox"
                  checked={learning.includesHandsOnExercises}
                  onChange={(e) =>
                    setLearning((l) => ({ ...l, includesHandsOnExercises: e.target.checked }))
                  }
                  className="h-4 w-4 accent-accent"
                />
                <span>Included hands-on labs or implementation exercises</span>
              </label>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border-default pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" disabled={submitting}>
            {submitting ? 'Saving evidence...' : 'Save evidence'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
