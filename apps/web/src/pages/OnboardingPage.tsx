import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { RoleDetailDto } from '@internship-os/shared-types';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { AppShell } from '../components/layout/Layout';
import { Button } from '../components/ui/Button';
import { Input, Textarea } from '../components/ui/Field';
import { Panel } from '../components/ui/Panel';
import { ErrorState, Skeleton } from '../components/ui/States';

export function OnboardingPage() {
  const { profile, setProfile } = useAuth();
  const navigate = useNavigate();
  const [roles, setRoles] = useState<RoleDetailDto[]>([]);
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [institution, setInstitution] = useState(profile?.institution ?? '');
  const [graduationYear, setGraduationYear] = useState(
    profile?.graduationYear ? String(profile.graduationYear) : '2027'
  );
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [targetRoleId, setTargetRoleId] = useState(profile?.targetRoleId ?? '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getRoles()
      .then((list) => {
        setRoles(list);
        if (!targetRoleId && list[0]) {
          setTargetRoleId(list[0].id);
        }
      })
      .catch(() => setError('Failed to load target internship roles.'))
      .finally(() => setLoading(false));
  }, [targetRoleId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRoleId) {
      setError('Select a target internship role to continue.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const updated = await api.updateProfile({
        fullName: fullName.trim() || null,
        institution: institution.trim() || null,
        graduationYear: Number.parseInt(graduationYear, 10) || null,
        bio: bio.trim() || null,
        targetRoleId,
      });
      setProfile(updated);
      navigate('/app/evidence');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to save your profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="font-display text-3xl font-medium text-ink-primary">
            Set up your profile
          </h1>
          <p className="mt-2 font-body text-base text-ink-secondary">
            Choose the internship role you are preparing for so InternshipOS can weight your
            evidence accurately.
          </p>
        </div>

        {loading ? (
          <Skeleton className="h-96 w-full" />
        ) : (
          <Panel variant="raised" className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-5">
              {error ? <ErrorState message={error} /> : null}
              <Input
                id="onboard-name"
                label="Full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  id="onboard-school"
                  label="College or university"
                  required
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                />
                <Input
                  id="onboard-year"
                  label="Expected graduation year"
                  type="number"
                  min={2020}
                  max={2040}
                  required
                  value={graduationYear}
                  onChange={(e) => setGraduationYear(e.target.value)}
                />
              </div>
              <Textarea
                id="onboard-bio"
                label="Short bio"
                placeholder="What kind of engineering problems are you focusing on this year?"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />

              <fieldset className="space-y-2.5">
                <legend className="text-sm font-ui font-medium text-ink-secondary">
                  Target internship role <span className="text-status-error">*</span>
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {roles.map((role) => {
                    const selected = targetRoleId === role.id;
                    return (
                      <label
                        key={role.id}
                        className={[
                          'flex cursor-pointer flex-col rounded-md border p-4 transition-colors duration-150',
                          selected
                            ? 'border-accent bg-surface-raised shadow-emboss-raised'
                            : 'border-border-default bg-surface hover:border-border-strong',
                        ].join(' ')}
                      >
                        <input
                          type="radio"
                          name="targetRole"
                          value={role.id}
                          checked={selected}
                          onChange={() => setTargetRoleId(role.id)}
                          className="sr-only"
                        />
                        <span className="font-ui text-sm font-semibold text-ink-primary">
                          {role.name}
                        </span>
                        <span className="mt-1 font-body text-xs text-ink-secondary">
                          {role.description}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="accent" disabled={saving}>
                  {saving ? 'Saving profile...' : 'Continue to evidence'}
                </Button>
              </div>
            </form>
          </Panel>
        )}
      </div>
    </AppShell>
  );
}
