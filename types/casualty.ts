export type StatusTag = 'GOOD' | 'BAD' | 'CRITICAL';

export interface TimelineVitals {
  hr?: number;
  bp?: string;
  rr?: number;
  spo2?: number | string;
  temp?: number;
  gcs?: number;
  glucose?: number;
}

export interface TimelineEntry {
  minute: number;
  statusTag: StatusTag;
  vitals: TimelineVitals;
  clinicalNotes: string;
  treatmentActions: string[];
  outcomeNotes: string;
  investigationNotes: string;
}

export interface AvatarFile {
  name: string;
  type: string;
  dataUrl: string;
}

export interface Casualty {
  id: string;
  title: string;
  scenarioType: string;
  severityTags: string[];
  injurySummary: string;
  bodyWeightKg?: number;
  weightAdjustedDosageNotes?: string;
  avatar?: AvatarFile;
  patientName?: string;
  patientAge?: number;
  patientSex?: string;
  patientIdNumber?: string;
  magTagSerialNumber?: string;
  timeline: TimelineEntry[];
  // Present for imported scenarios that had at least one treated-vs-untreated decision point:
  // the same minutes, following the "if adequately treated" branch instead of the default.
  timelineTreated?: TimelineEntry[];
  createdAt: string;
  updatedAt: string;
}
