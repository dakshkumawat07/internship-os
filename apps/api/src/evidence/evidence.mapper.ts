import {
  EvidenceCategory,
  EvidenceDto,
  EvidenceType,
  RubricAnswersV1,
  VerificationStatus,
} from '@internship-os/shared-types';
import { deriveScoresFromRubricV1 } from '../lib/rubric';

export interface EvidenceWithRelations {
  id: string;
  type: string;
  category: string;
  title: string;
  description: string | null;
  artifactId: string | null;
  corroboratesArtifactId: string | null;
  declaredArtifactId: string | null;
  activityDate: Date;
  sourceUrl: string | null;
  demoUrl: string | null;
  verificationStatus: string;
  createdAt: Date;
  updatedAt: Date;
  evidenceSkills: Array<{
    id: string;
    skillId: string;
    questionSetVersion: string;
    answers: unknown;
    skill: { slug: string; name: string };
  }>;
  artifact: {
    artifactKeys: Array<{
      id: string;
      artifactId: string;
      keyType: string;
      normalizedValue: string;
      createdAt: Date;
    }>;
  } | null;
  certificateDetail: {
    issuingOrganization: string | null;
    courseName: string | null;
    completionDate: Date | null;
    credentialUrl: string | null;
  } | null;
  gitHubRepositoryLink: {
    repoOwner: string | null;
    repoName: string | null;
    description: string | null;
    repoUrl: string | null;
  } | null;
  hackathonDetail: {
    eventName: string | null;
    organizer: string | null;
    eventDate: Date | null;
    teamSize: number | null;
    placement: string | null;
    contributionDescription: string | null;
  } | null;
}

export function mapEvidenceToDto(row: EvidenceWithRelations): EvidenceDto {
  const category = row.category as EvidenceCategory;
  const hasVerificationUrl = Boolean(
    row.sourceUrl || row.demoUrl || row.certificateDetail?.credentialUrl
  );

  return {
    id: row.id,
    type: row.type as EvidenceType,
    category,
    title: row.title,
    description: row.description,
    artifactId: row.artifactId,
    corroboratesArtifactId: row.corroboratesArtifactId,
    declaredArtifactId: row.declaredArtifactId,
    activityDate: row.activityDate.toISOString(),
    sourceUrl: row.sourceUrl,
    demoUrl: row.demoUrl,
    verificationStatus: row.verificationStatus as VerificationStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    skills: row.evidenceSkills.map((es) => {
      let derivedPreview: { practicalDepth: number | null; quality: number | null } | undefined;
      try {
        const derived = deriveScoresFromRubricV1({
          category,
          answers: es.answers as RubricAnswersV1,
          hasVerificationUrl,
          questionSetVersion: es.questionSetVersion,
        });
        derivedPreview = {
          practicalDepth: derived.practicalDepth,
          quality: derived.quality,
        };
      } catch {
        derivedPreview = undefined;
      }

      return {
        id: es.id,
        skillId: es.skillId,
        skillSlug: es.skill.slug,
        skillName: es.skill.name,
        questionSetVersion: es.questionSetVersion,
        answers: es.answers as RubricAnswersV1,
        derivedPreview,
      };
    }),
    artifactKeys: (row.artifact?.artifactKeys ?? []).map((k) => ({
      id: k.id,
      artifactId: k.artifactId,
      keyType: k.keyType as 'REPOSITORY' | 'PROJECT_DEMO',
      normalizedValue: k.normalizedValue,
      createdAt: k.createdAt.toISOString(),
    })),
    certificateDetail: row.certificateDetail
      ? {
          issuingOrganization: row.certificateDetail.issuingOrganization,
          courseName: row.certificateDetail.courseName,
          completionDate: row.certificateDetail.completionDate?.toISOString() ?? null,
          credentialUrl: row.certificateDetail.credentialUrl,
        }
      : null,
    gitHubRepositoryLink: row.gitHubRepositoryLink
      ? {
          repoOwner: row.gitHubRepositoryLink.repoOwner,
          repoName: row.gitHubRepositoryLink.repoName,
          description: row.gitHubRepositoryLink.description,
          repoUrl: row.gitHubRepositoryLink.repoUrl,
        }
      : null,
    hackathonDetail: row.hackathonDetail
      ? {
          eventName: row.hackathonDetail.eventName,
          organizer: row.hackathonDetail.organizer,
          eventDate: row.hackathonDetail.eventDate?.toISOString() ?? null,
          teamSize: row.hackathonDetail.teamSize,
          placement: row.hackathonDetail.placement,
          contributionDescription: row.hackathonDetail.contributionDescription,
        }
      : null,
  };
}
