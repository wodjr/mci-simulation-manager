import type { TimelineVitals } from '@/types/casualty';

interface VitalsBarProps {
  vitals: TimelineVitals;
}

const VITAL_FIELDS: Array<{ key: keyof TimelineVitals; label: string; unit: string }> = [
  { key: 'hr', label: 'HR', unit: 'bpm' },
  { key: 'bp', label: 'BP', unit: 'mmHg' },
  { key: 'rr', label: 'RR', unit: '/min' },
  { key: 'spo2', label: 'SpO2', unit: '%' },
  { key: 'temp', label: 'Temp', unit: '°C' },
  { key: 'gcs', label: 'GCS', unit: '/15' },
  { key: 'glucose', label: 'Glucose', unit: 'mmol/L' },
];

export function VitalsBar({ vitals }: VitalsBarProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {VITAL_FIELDS.map(({ key, label, unit }) => {
        const value = vitals[key];
        const hasValue = value !== undefined && value !== null && value !== '';
        return (
          <div key={key} className="min-w-[92px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 whitespace-nowrap text-lg font-semibold text-slate-900">
              {hasValue ? value : '—'}
              {hasValue && <span className="ml-1 text-xs font-normal text-slate-500">{unit}</span>}
            </p>
          </div>
        );
      })}
    </div>
  );
}
