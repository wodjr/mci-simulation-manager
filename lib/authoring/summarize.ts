import type { Casualty, TimelineEntry } from '@/types/casualty';

export interface VitalSummaryLine {
  label: string;
  text: string;
}

export interface TimedNote {
  minute: number;
  text: string;
}

export interface TimedActionNote extends TimedNote {
  tone: 'BAD' | 'GOOD';
}

export interface CasualtySummary {
  injuries: string[];
  bodyWeightKg?: number;
  weightAdjustedDosageNotes?: string;
  vitals: VitalSummaryLine[];
  treatmentTimeline: TimedNote[];
  actionNotes: TimedActionNote[];
  investigations: TimedNote[];
}

// Must match the labels lib/parser.ts writes into TimelineEntry.clinicalNotes, so annotation
// markers (⚠/✓) written against a vital line can be matched back up to that vital here.
const VITAL_FIELDS: Array<{ key: keyof TimelineEntry['vitals']; label: string }> = [
  { key: 'hr', label: 'Heart Rate' },
  { key: 'bp', label: 'Blood Pressure' },
  { key: 'rr', label: 'Respiratory Rate' },
  { key: 'spo2', label: 'SpO2' },
  { key: 'temp', label: 'Temperature' },
  { key: 'gcs', label: 'GCS' },
  { key: 'glucose', label: 'Glucose' },
];

function vitalValueText(entry: TimelineEntry, key: keyof TimelineEntry['vitals']): string | null {
  const value = entry.vitals[key];
  if (value === undefined || value === null || value === '') return null;
  return String(value);
}

function annotationTone(entry: TimelineEntry, label: string): 'BAD' | 'GOOD' | null {
  const line = entry.clinicalNotes.split('\n').find((l) => l.startsWith(`${label}:`));
  if (!line) return null;
  if (line.includes('⚠')) return 'BAD';
  if (line.includes('✓')) return 'GOOD';
  return null;
}

function summarizeVital(timeline: TimelineEntry[], key: keyof TimelineEntry['vitals'], label: string): VitalSummaryLine | null {
  const segments: string[] = [];
  let lastValue: string | null = null;

  for (const entry of timeline) {
    const value = vitalValueText(entry, key);
    if (value === null || value === lastValue) continue;
    const tone = annotationTone(entry, label);
    const flag = tone === 'BAD' ? ' ⚠' : tone === 'GOOD' ? ' ✓' : '';
    segments.push(`${value} at ${entry.minute} min${flag}`);
    lastValue = value;
  }

  return segments.length > 0 ? { label, text: segments.join(' → ') } : null;
}

function summarizeTreatment(timeline: TimelineEntry[]): TimedNote[] {
  const notes: TimedNote[] = [];
  let previous: string[] = [];

  for (const entry of timeline) {
    const introduced = entry.treatmentActions.filter((action) => !previous.includes(action));
    for (const action of introduced) notes.push({ minute: entry.minute, text: action });
    previous = entry.treatmentActions;
  }

  return notes;
}

function summarizeActionNotes(timeline: TimelineEntry[]): TimedActionNote[] {
  const notes: TimedActionNote[] = [];
  const lastTextByCategoryTone: Record<string, string> = {};

  for (const entry of timeline) {
    for (const rawLine of entry.clinicalNotes.split('\n')) {
      const separatorIndex = rawLine.indexOf(':');
      if (separatorIndex === -1) continue;
      const category = rawLine.slice(0, separatorIndex).trim();
      const rest = rawLine.slice(separatorIndex + 1);

      for (const part of rest.split('|')) {
        const trimmed = part.trim();
        const tone: 'BAD' | 'GOOD' | null = trimmed.startsWith('⚠') ? 'BAD' : trimmed.startsWith('✓') ? 'GOOD' : null;
        if (!tone) continue;

        const cleaned = trimmed.replace(/^[⚠✓]\s*/, '');
        const key = `${category}:${tone}`;
        if (lastTextByCategoryTone[key] === cleaned) continue;
        lastTextByCategoryTone[key] = cleaned;
        notes.push({ minute: entry.minute, tone, text: `${category}: ${cleaned}` });
      }
    }
  }

  return notes;
}

function summarizeInvestigations(timeline: TimelineEntry[]): TimedNote[] {
  const notes: TimedNote[] = [];
  let previous = '';

  for (const entry of timeline) {
    const text = entry.investigationNotes.trim();
    if (text && text !== previous) notes.push({ minute: entry.minute, text });
    previous = text;
  }

  return notes;
}

export function buildCasualtySummary(casualty: Casualty): CasualtySummary {
  const vitals = VITAL_FIELDS.map(({ key, label }) => summarizeVital(casualty.timeline, key, label)).filter(
    (line): line is VitalSummaryLine => Boolean(line)
  );

  return {
    injuries: casualty.injurySummary
      .split(';')
      .map((part) => part.trim())
      .filter(Boolean),
    bodyWeightKg: casualty.bodyWeightKg,
    weightAdjustedDosageNotes: casualty.weightAdjustedDosageNotes,
    vitals,
    treatmentTimeline: summarizeTreatment(casualty.timeline),
    actionNotes: summarizeActionNotes(casualty.timeline),
    investigations: summarizeInvestigations(casualty.timeline),
  };
}
