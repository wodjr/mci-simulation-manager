import type { CasualtyProfile } from '@/types/project';

export const STAGING_SLOT_COUNT = 8;

// Blank staging slots — filled via the Clone action in the Authoring Casualty Library.
export const defaultCasualtyProfiles: CasualtyProfile[] = Array.from(
  { length: STAGING_SLOT_COUNT },
  (_, i) => ({
    id: `slot-${i + 1}`,
    code: '',
    name: '',
    age: '',
    sex: '',
    imageUrl: '',
    injuries: [],
    vitalSigns: {
      heartRate: '',
      respiratoryRate: '',
      bloodPressure: '',
      oxygenSaturation: '',
    },
    notes: '',
  })
);
