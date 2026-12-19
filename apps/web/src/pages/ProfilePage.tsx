import React, { useEffect, useState } from 'react';
import type { RoleDetailDto } from '@internship-os/shared-types';
import { api, ApiClientError } from '../lib/api';
import { useAuth } from '../lib/auth-context';
import { AppShell } from '../components/layout/Layout';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Field';
import { Panel } from '../components/ui/Panel';
import { ErrorState } from '../components/ui/States';

export function ProfilePage() {
  const { profile, setProfile } = useAuth();
  const [roles, setRoles] = useState<RoleDetailDto[]>([]);
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [institution, setInstitution] = useState(profile?.institution ?? '');
  const [graduationYear, setGraduationYear] = useState(
    profile?.graduationYear ? String(profile.graduationYear) : ''
  );
  const [bio, setBio] = useState(profile?.bio ?? '');
  const [targetRoleId, setTargetRoleId] = useState(profile?.targetRoleId ?? '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getRoles().then(setRoles).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const updated = await api.updateProfile({
        fullName: fullName.trim() || null,
        institution: institution.trim() || null,
        graduationYear: graduationYear ? Number.parseInt(graduationYear, 10) : null,
        bio: bio.trim() || null,
        targetRoleId: targetRoleId || null,
      });
      setProfile(updated);
      setSavedMsg('Profile updated.');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="font-display text-3xl font-medium text-ink-primary">Profile</h1>
          <p className="mt-1 font-body text-sm text-ink-secondary">
            Account email: <span className="ios-numeric">{profile?.email}</span>
          </p>
        </div>

        <Panel variant="raised" className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error ? <ErrorState message={error} /> : null}
            {savedMsg ? (
              <p
                role="status"
                className="rounded-md border border-status-success-border bg-status-success-bg px-4 py-2.5 text-sm text-status-success"
              >
                {savedMsg}
              </p>
            ) : null}

            <Input
              id="profile-name"
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="profile-school"
                label="College or university"
                value={institution}
                onChange={(e) => setInstitution(e.target.value)}
              />
              <Input
                id="profile-year"
                label="Expected graduation year"
                type="number"
                min={2020}
                max={2040}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
              />
            </div>
            <Select
              id="profile-role"
              label="Target internship role"
              value={targetRoleId}
              onChange={(e) => setTargetRoleId(e.target.value)}
            >
              <option value="">Select a role</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
            <Textarea
              id="profile-bio"
              label="Bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
            <div className="flex justify-end">
              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? 'Saving...' : 'Save changes'}
              </Button>
            </div>
          </form>
        </Panel>
      </div>
    </AppShell>
  );
}
