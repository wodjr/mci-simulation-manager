import type { CasualtyProfile } from '@/types/project';
import { defaultCasualtyProfiles } from '@/data/casualties';

export function mergeCasualtyProfiles(overrides: Record<string, CasualtyProfile>): CasualtyProfile[] {
  return defaultCasualtyProfiles.map((profile) => ({ ...profile, ...overrides[profile.id] }));
}
