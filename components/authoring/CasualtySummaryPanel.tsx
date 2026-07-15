import type { ReactNode } from 'react';
import type { CasualtySummary } from '@/lib/authoring/summarize';

interface CasualtySummaryPanelProps {
  summary: CasualtySummary;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">{title}</h3>
      <div className="mt-3 space-y-2 text-sm text-slate-700">{children}</div>
    </div>
  );
}

export function CasualtySummaryPanel({ summary }: CasualtySummaryPanelProps) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold text-slate-900">Full scenario summary</h2>
      <p className="mt-1 text-sm text-slate-500">Every change across the whole timeline, in one place.</p>

      <div className="mt-6 space-y-6">
        {summary.injuries.length > 0 && (
          <Section title="Injuries">
            <ul className="list-disc space-y-1 pl-5">
              {summary.injuries.map((injury) => (
                <li key={injury}>{injury}</li>
              ))}
            </ul>
          </Section>
        )}

        {(summary.bodyWeightKg || summary.weightAdjustedDosageNotes) && (
          <Section title="Patient info">
            {summary.bodyWeightKg && (
              <p>
                <span className="font-semibold text-slate-900">Body weight: </span>
                {summary.bodyWeightKg} kg
              </p>
            )}
            {summary.weightAdjustedDosageNotes && (
              <p>
                <span className="font-semibold text-slate-900">Weight-adjusted dosage: </span>
                {summary.weightAdjustedDosageNotes}
              </p>
            )}
          </Section>
        )}

        {summary.vitals.length > 0 && (
          <Section title="Vitals">
            <ul className="space-y-1.5 pl-1">
              {summary.vitals.map((line) => (
                <li key={line.label} className="rounded-xl bg-slate-50 px-3 py-2">
                  <span className="font-semibold text-slate-900">{line.label}: </span>
                  {line.text}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {summary.treatmentTimeline.length > 0 && (
          <Section title="Treatment timeline">
            <ol className="space-y-1.5">
              {summary.treatmentTimeline.map((note, index) => (
                <li key={index} className="flex gap-3">
                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-500">{note.minute} min</span>
                  <span>{note.text}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {summary.actionNotes.length > 0 && (
          <Section title="Deterioration / improvement notes">
            <ol className="space-y-1.5">
              {summary.actionNotes.map((note, index) => (
                <li key={index} className="flex gap-3">
                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-500">{note.minute} min</span>
                  <span className={note.tone === 'BAD' ? 'text-rose-700' : 'text-emerald-700'}>
                    {note.tone === 'BAD' ? '⚠ ' : '✓ '}
                    {note.text}
                  </span>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {summary.investigations.length > 0 && (
          <Section title="Investigations">
            <ol className="space-y-1.5">
              {summary.investigations.map((note, index) => (
                <li key={index} className="flex gap-3">
                  <span className="shrink-0 font-mono text-xs font-semibold text-slate-500">{note.minute} min</span>
                  <span>{note.text}</span>
                </li>
              ))}
            </ol>
          </Section>
        )}
      </div>
    </div>
  );
}
