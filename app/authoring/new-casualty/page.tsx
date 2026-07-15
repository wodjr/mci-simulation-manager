'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addCasualty } from '@/lib/authoring/storage';
import { Button } from '@/components/authoring/Button';
import { TextInput } from '@/components/authoring/TextInput';
import { Select } from '@/components/authoring/Select';
import { AvatarUpload } from '@/components/authoring/AvatarUpload';
import {
  CasualtyTimelineBuilder,
  createInitialSegments,
  segmentsToTimeline,
  MIN_TIMELINE_MINUTES,
  type TimelineSegment,
} from '@/components/authoring/CasualtyTimelineBuilder';
import type { AvatarFile, Casualty } from '@/types/casualty';

export default function AddNewCasualtyPage() {
  const router = useRouter();
  const [scenarioType, setScenarioType] = useState('Paediatric Trauma');
  const [injurySummary, setInjurySummary] = useState('');
  const [severityTags, setSeverityTags] = useState('Red, Critical');
  const [bodyWeightKg, setBodyWeightKg] = useState('');
  const [weightAdjustedDosageNotes, setWeightAdjustedDosageNotes] = useState('');
  const [avatar, setAvatar] = useState<AvatarFile | undefined>(undefined);
  const [patientName, setPatientName] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [patientSex, setPatientSex] = useState('');
  const [patientIdNumber, setPatientIdNumber] = useState('');
  const [magTagSerialNumber, setMagTagSerialNumber] = useState('');
  const [segments, setSegments] = useState<TimelineSegment[]>(createInitialSegments);
  const [maxMinute, setMaxMinute] = useState(MIN_TIMELINE_MINUTES);
  const [isSaving, setIsSaving] = useState(false);

  const canSave = patientName.trim().length > 0 && injurySummary.trim().length > 0;

  async function handleSave() {
    if (!canSave) return;
    setIsSaving(true);

    const trimmedName = patientName.trim();
    const newCasualty: Casualty = {
      id: `${trimmedName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      title: trimmedName,
      scenarioType: scenarioType.trim(),
      injurySummary: injurySummary.trim(),
      severityTags: severityTags.split(',').map((tag) => tag.trim()).filter(Boolean),
      bodyWeightKg: bodyWeightKg ? Number(bodyWeightKg) : undefined,
      weightAdjustedDosageNotes: weightAdjustedDosageNotes.trim() || undefined,
      avatar,
      patientName: trimmedName,
      patientAge: patientAge ? Number(patientAge) : undefined,
      patientSex: patientSex.trim() || undefined,
      patientIdNumber: patientIdNumber.trim() || undefined,
      magTagSerialNumber: magTagSerialNumber.trim() || undefined,
      timeline: segmentsToTimeline(segments, maxMinute),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    addCasualty(newCasualty);
    setIsSaving(false);
    router.push('/authoring/library');
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Add New Casualty</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">Author a new casualty scenario</h1>
            <p className="mt-2 text-slate-600">Create a new scenario, then drag clinical parameters onto the timeline.</p>
          </div>
          <Button variant="secondary" onClick={() => router.push('/authoring/library')}>
            Back to Library
          </Button>
        </div>

        <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="grid min-w-0 gap-6">
            <div className="sm:max-w-sm">
              <Select label="Scenario type" value={scenarioType} onChange={(event) => setScenarioType(event.target.value)}>
                <option>Paediatric Trauma</option>
                <option>Blunt Trauma</option>
                <option>Penetrating Trauma</option>
                <option>Blast Injury</option>
                <option>Crush Injury</option>
                <option>Burns</option>
                <option>Head Injury</option>
                <option>Spinal Injury</option>
                <option>Abdominal Trauma</option>
                <option>Fracture / Orthopaedic Injury</option>
                <option>Respiratory Failure</option>
                <option>Shock / Hemorrhage</option>
                <option>Cardiac Arrest</option>
                <option>Anaphylaxis</option>
                <option>Drowning / Near-Drowning</option>
                <option>Electrical Injury</option>
                <option>Chemical Exposure</option>
                <option>Sepsis / Infection</option>
                <option>Psychological / Behavioural</option>
                <option>Multi-system Trauma</option>
              </Select>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-lg font-semibold text-slate-900">Patient information</h2>
              <p className="mt-2 text-slate-600">Identifying details for this casualty, plus its avatar image or 3D model.</p>
              <div className="mt-4">
                <AvatarUpload value={avatar} onChange={setAvatar} />
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <TextInput label="Patient name" value={patientName} onChange={(event) => setPatientName(event.target.value)} />
                <TextInput label="MagTag serial number" value={magTagSerialNumber} onChange={(event) => setMagTagSerialNumber(event.target.value)} />
                <TextInput label="Age" type="number" value={patientAge} onChange={(event) => setPatientAge(event.target.value)} />
                <TextInput label="Sex" value={patientSex} onChange={(event) => setPatientSex(event.target.value)} />
                <TextInput label="Patient ID / MRN" value={patientIdNumber} onChange={(event) => setPatientIdNumber(event.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput label="Severity tags" value={severityTags} onChange={(event) => setSeverityTags(event.target.value)} />
              <label className="block text-sm font-medium text-slate-700">
                Injury summary
                <textarea
                  rows={4}
                  value={injurySummary}
                  onChange={(event) => setInjurySummary(event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <TextInput
                label="Body weight (kg)"
                type="number"
                value={bodyWeightKg}
                onChange={(event) => setBodyWeightKg(event.target.value)}
              />
              <label className="block text-sm font-medium text-slate-700">
                Weight-adjusted dosage notes
                <textarea
                  rows={2}
                  value={weightAdjustedDosageNotes}
                  onChange={(event) => setWeightAdjustedDosageNotes(event.target.value)}
                  className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
                />
              </label>
            </div>

            <div className="min-w-0 rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <h2 className="text-lg font-semibold text-slate-900">Timeline builder</h2>
              <p className="mt-2 text-slate-600">
                Drag a clinical parameter onto the timeline (or tap a parameter, then tap the timeline) to place it. Drag a
                clip&apos;s right edge to stretch how long that value holds.
              </p>
              <div className="mt-6 min-w-0">
                <CasualtyTimelineBuilder segments={segments} onChange={setSegments} maxMinute={maxMinute} onMaxMinuteChange={setMaxMinute} />
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => router.push('/authoring/library')} type="button">
                Cancel
              </Button>
              <Button variant="primary" onClick={handleSave} disabled={!canSave || isSaving}>
                {isSaving ? 'Saving…' : 'Save casualty'}
              </Button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
