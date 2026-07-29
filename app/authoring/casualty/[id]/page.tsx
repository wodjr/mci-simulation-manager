'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { getCasualtyById, updateCasualty } from '@/lib/authoring/storage';
import { buildCasualtySummary } from '@/lib/authoring/summarize';
import { TimelinePlayer } from '@/components/authoring/TimelinePlayer';
import { CasualtySummaryPanel } from '@/components/authoring/CasualtySummaryPanel';
import { StatusTag } from '@/components/authoring/StatusTag';
import { Button } from '@/components/authoring/Button';
import { TextInput } from '@/components/authoring/TextInput';
import { Select } from '@/components/authoring/Select';
import { AvatarUpload } from '@/components/authoring/AvatarUpload';
import {
  CasualtyTimelineBuilder,
  timelineToSegments,
  segmentsToTimeline,
  MIN_TIMELINE_MINUTES,
  type TimelineSegment,
} from '@/components/authoring/CasualtyTimelineBuilder';
import type { AvatarFile, Casualty } from '@/types/casualty';

interface CasualtyDetailPageProps {
  params: { id: string };
}

type ViewTab = 'summary' | 'simulation' | 'edit';
type TreatmentFlow = 'untreated' | 'treated';

export default function CasualtyDetailPage({ params }: CasualtyDetailPageProps) {
  const { id } = params;
  const [casualty, setCasualty] = useState<Casualty | null>(null);
  const [selectedMinute, setSelectedMinute] = useState<number>(1);
  const [activeTab, setActiveTab] = useState<ViewTab>('summary');
  const [flow, setFlow] = useState<TreatmentFlow>('untreated');
  const [segments, setSegments] = useState<TimelineSegment[]>([]);
  const [maxMinute, setMaxMinute] = useState<number>(MIN_TIMELINE_MINUTES);
  const [savedSegments, setSavedSegments] = useState<TimelineSegment[]>([]);
  const [savedMaxMinute, setSavedMaxMinute] = useState<number>(MIN_TIMELINE_MINUTES);

  // Edit-info form state
  const [editScenarioType, setEditScenarioType] = useState('');
  const [editInjurySummary, setEditInjurySummary] = useState('');
  const [editSeverityTags, setEditSeverityTags] = useState('');
  const [editBodyWeightKg, setEditBodyWeightKg] = useState('');
  const [editWeightAdjustedDosageNotes, setEditWeightAdjustedDosageNotes] = useState('');
  const [editAvatar, setEditAvatar] = useState<AvatarFile | undefined>(undefined);
  const [editPatientName, setEditPatientName] = useState('');
  const [editPatientAge, setEditPatientAge] = useState('');
  const [editPatientSex, setEditPatientSex] = useState('');
  const [editPatientIdNumber, setEditPatientIdNumber] = useState('');
  const [editMagTagSerialNumber, setEditMagTagSerialNumber] = useState('');
  const [isInfoSaving, setIsInfoSaving] = useState(false);
  const [infoSaveError, setInfoSaveError] = useState('');

  useEffect(() => {
    const loaded = getCasualtyById(id);
    if (loaded) {
      setCasualty(loaded);
      setSelectedMinute(loaded.timeline[0]?.minute ?? 1);
      // Populate edit form
      setEditScenarioType(loaded.scenarioType ?? 'Paediatric Trauma');
      setEditInjurySummary(loaded.injurySummary ?? '');
      setEditSeverityTags(loaded.severityTags.join(', '));
      setEditBodyWeightKg(loaded.bodyWeightKg !== undefined ? String(loaded.bodyWeightKg) : '');
      setEditWeightAdjustedDosageNotes(loaded.weightAdjustedDosageNotes ?? '');
      setEditAvatar(loaded.avatar);
      setEditPatientName(loaded.patientName ?? '');
      setEditPatientAge(loaded.patientAge !== undefined ? String(loaded.patientAge) : '');
      setEditPatientSex(loaded.patientSex ?? '');
      setEditPatientIdNumber(loaded.patientIdNumber ?? '');
      setEditMagTagSerialNumber(loaded.magTagSerialNumber ?? '');
    }
  }, [id]);

  useEffect(() => {
    if (!casualty) return;
    const timelineForFlow = flow === 'treated' && casualty.timelineTreated ? casualty.timelineTreated : casualty.timeline;
    const derivedSegments = timelineToSegments(timelineForFlow);
    const lastMinute = timelineForFlow[timelineForFlow.length - 1]?.minute ?? 0;
    const derivedMaxMinute = Math.max(lastMinute, MIN_TIMELINE_MINUTES);
    setSegments(derivedSegments);
    setSavedSegments(derivedSegments);
    setMaxMinute(derivedMaxMinute);
    setSavedMaxMinute(derivedMaxMinute);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [casualty?.id, flow]);

  const hasAlternateFlow = Boolean(
    casualty?.timelineTreated && JSON.stringify(casualty.timelineTreated) !== JSON.stringify(casualty.timeline)
  );
  const activeTimeline = useMemo(() => segmentsToTimeline(segments, maxMinute), [segments, maxMinute]);

  const isDirty = useMemo(
    () => maxMinute !== savedMaxMinute || JSON.stringify(segments) !== JSON.stringify(savedSegments),
    [segments, maxMinute, savedSegments, savedMaxMinute]
  );

  const summary = useMemo(() => (casualty ? buildCasualtySummary(casualty) : null), [casualty]);
  const overallSeverity = casualty?.severityTags.find((tag) => tag !== 'Imported');

  function handleSegmentsChange(nextSegments: TimelineSegment[]) {
    setSegments(nextSegments);
  }

  function handleMaxMinuteChange(nextMaxMinute: number) {
    setMaxMinute(nextMaxMinute);
  }

  function handleSaveTimeline() {
    if (!casualty) return;
    const timelineKey = flow === 'treated' && casualty.timelineTreated ? 'timelineTreated' : 'timeline';
    const nextTimeline = segmentsToTimeline(segments, maxMinute);
    const nextCasualty: Casualty = { ...casualty, [timelineKey]: nextTimeline, updatedAt: new Date().toISOString() };
    setCasualty(nextCasualty);
    updateCasualty(nextCasualty);
    setSavedSegments(segments);
    setSavedMaxMinute(maxMinute);
  }

  function handleUndoTimeline() {
    setSegments(savedSegments);
    setMaxMinute(savedMaxMinute);
  }

  function handleSaveInfo() {
    if (!casualty) return;
    setIsInfoSaving(true);
    setInfoSaveError('');
    const trimmedName = editPatientName.trim();
    const nextCasualty: Casualty = {
      ...casualty,
      title: trimmedName || casualty.title,
      scenarioType: editScenarioType.trim(),
      injurySummary: editInjurySummary.trim(),
      severityTags: editSeverityTags.split(',').map((t) => t.trim()).filter(Boolean),
      bodyWeightKg: editBodyWeightKg ? Number(editBodyWeightKg) : undefined,
      weightAdjustedDosageNotes: editWeightAdjustedDosageNotes.trim() || undefined,
      avatar: editAvatar,
      patientName: trimmedName || undefined,
      patientAge: editPatientAge ? Number(editPatientAge) : undefined,
      patientSex: editPatientSex.trim() || undefined,
      patientIdNumber: editPatientIdNumber.trim() || undefined,
      magTagSerialNumber: editMagTagSerialNumber.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    try {
      updateCasualty(nextCasualty);
      setCasualty(nextCasualty);
      setActiveTab('summary');
    } catch {
      // Storage quota exceeded — retry without the avatar image
      try {
        const withoutAvatar: Casualty = { ...nextCasualty, avatar: undefined };
        updateCasualty(withoutAvatar);
        setCasualty(withoutAvatar);
        setEditAvatar(undefined);
        setActiveTab('summary');
        setInfoSaveError('Saved without avatar — the image was too large for browser storage. Upload a smaller image (under 2 MB) if needed.');
      } catch {
        setInfoSaveError('Could not save. Browser storage may be full. Try clearing the casualty library and re-importing.');
      }
    } finally {
      setIsInfoSaving(false);
    }
  }

  if (!casualty) {
    return (
      <main className="min-h-screen bg-slate-50 p-6">
        <div className="mx-auto max-w-5xl">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-slate-700">Loading casualty data…</p>
            <p className="mt-4 text-slate-500">If this casualty was saved in the browser, it should appear here once loaded.</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            {casualty.avatar &&
              (casualty.avatar.type.startsWith('image/') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={casualty.avatar.dataUrl}
                  alt={casualty.patientName ?? casualty.title}
                  className="h-20 w-20 shrink-0 rounded-2xl border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white text-center text-xs text-slate-500">
                  <span aria-hidden>🧊</span>
                  <span className="mt-1 px-1 leading-tight break-words">{casualty.avatar.name}</span>
                </div>
              ))}
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Casualty Detail</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold text-slate-900">{casualty.title}</h1>
                {overallSeverity && (
                  <StatusTag label={overallSeverity} status={overallSeverity === 'Critical' ? 'CRITICAL' : overallSeverity === 'Bad' ? 'BAD' : 'GOOD'} />
                )}
              </div>
              <p className="mt-2 text-slate-600">{casualty.injurySummary}</p>
              {(casualty.patientName || casualty.patientAge || casualty.patientSex || casualty.patientIdNumber || casualty.magTagSerialNumber) && (
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                  {casualty.patientName && <span><span className="font-semibold text-slate-700">Name:</span> {casualty.patientName}</span>}
                  {casualty.patientAge !== undefined && <span><span className="font-semibold text-slate-700">Age:</span> {casualty.patientAge}</span>}
                  {casualty.patientSex && <span><span className="font-semibold text-slate-700">Sex:</span> {casualty.patientSex}</span>}
                  {casualty.patientIdNumber && <span><span className="font-semibold text-slate-700">Patient ID:</span> {casualty.patientIdNumber}</span>}
                  {casualty.magTagSerialNumber && <span><span className="font-semibold text-slate-700">MagTag:</span> {casualty.magTagSerialNumber}</span>}
                </p>
              )}
              {(casualty.bodyWeightKg || casualty.weightAdjustedDosageNotes) && (
                <p className="mt-2 text-sm text-slate-500">
                  {casualty.bodyWeightKg && <span className="font-semibold text-slate-700">Body weight: {casualty.bodyWeightKg} kg</span>}
                  {casualty.bodyWeightKg && casualty.weightAdjustedDosageNotes && <span className="mx-2">&middot;</span>}
                  {casualty.weightAdjustedDosageNotes}
                </p>
              )}
            </div>
          </div>
          <Link href="/authoring/library" className="inline-flex items-center rounded-lg border border-slate-900 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100">
            Back to Library
          </Link>
        </div>

        <div className="mb-6 inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'summary' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Full Summary
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('simulation')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'simulation' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Simulation Playback
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('edit')}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'edit' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Edit Info
          </button>
        </div>

        {activeTab === 'summary' && summary && <CasualtySummaryPanel summary={summary} />}

        {activeTab === 'edit' && (
          <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="grid min-w-0 gap-6">
              <div className="sm:max-w-sm">
                <Select label="Scenario type" value={editScenarioType} onChange={(e) => setEditScenarioType(e.target.value)}>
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
                  <AvatarUpload value={editAvatar} onChange={setEditAvatar} />
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <TextInput label="Patient name" value={editPatientName} onChange={(e) => setEditPatientName(e.target.value)} />
                  <TextInput label="MagTag serial number" value={editMagTagSerialNumber} onChange={(e) => setEditMagTagSerialNumber(e.target.value)} />
                  <TextInput label="Age" type="number" value={editPatientAge} onChange={(e) => setEditPatientAge(e.target.value)} />
                  <TextInput label="Sex" value={editPatientSex} onChange={(e) => setEditPatientSex(e.target.value)} />
                  <TextInput label="Patient ID / MRN" value={editPatientIdNumber} onChange={(e) => setEditPatientIdNumber(e.target.value)} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput label="Severity tags" value={editSeverityTags} onChange={(e) => setEditSeverityTags(e.target.value)} />
                <label className="block text-sm font-medium text-slate-700">
                  Injury summary
                  <textarea
                    rows={4}
                    value={editInjurySummary}
                    onChange={(e) => setEditInjurySummary(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
                  />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                  label="Body weight (kg)"
                  type="number"
                  value={editBodyWeightKg}
                  onChange={(e) => setEditBodyWeightKg(e.target.value)}
                />
                <label className="block text-sm font-medium text-slate-700">
                  Weight-adjusted dosage notes
                  <textarea
                    rows={2}
                    value={editWeightAdjustedDosageNotes}
                    onChange={(e) => setEditWeightAdjustedDosageNotes(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
                  />
                </label>
              </div>

              {infoSaveError && (
                <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{infoSaveError}</p>
              )}
              <div className="flex justify-end gap-3">
                <Button variant="secondary" onClick={() => setActiveTab('summary')} type="button">
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSaveInfo} disabled={isInfoSaving}>
                  {isInfoSaving ? 'Saving…' : 'Save changes'}
                </Button>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'simulation' && (
          <section className="min-w-0 space-y-6">
            {hasAlternateFlow && (
              <div className="flex flex-wrap items-center gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <span className="text-sm font-semibold text-slate-700">Treatment flow:</span>
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1">
                  <button
                    type="button"
                    onClick={() => setFlow('untreated')}
                    className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
                      flow === 'untreated' ? 'bg-rose-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    ⚠ If not treated
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlow('treated')}
                    className={`rounded-md px-3 py-1.5 text-sm font-semibold transition ${
                      flow === 'treated' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    ✓ If adequately treated
                  </button>
                </div>
                <span className="text-sm text-slate-500">
                  {flow === 'treated'
                    ? 'Vitals and status follow the correct-treatment outcome.'
                    : 'Vitals and status follow the deterioration outcome.'}
                </span>
              </div>
            )}

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <TimelinePlayer
                timeline={activeTimeline}
                segments={segments}
                selectedMinute={selectedMinute}
                onSelectMinute={setSelectedMinute}
              />
            </div>

            {isDirty && (
              <div className="sticky top-4 z-20 flex shrink-0 items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 shadow-sm">
                <span className="text-sm font-medium text-amber-800">Unsaved changes</span>
                <Button type="button" variant="secondary" onClick={handleUndoTimeline}>
                  Undo
                </Button>
                <Button type="button" variant="primary" onClick={handleSaveTimeline}>
                  Save
                </Button>
              </div>
            )}

            <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Timeline</h2>
                  <p className="mt-2 text-slate-600">
                    Same track view as the authoring builder — click a clip to edit it in place, or tap a clinical parameter
                    above then tap the timeline to add one.
                  </p>
                </div>
              </div>
              <div className="mt-6 min-w-0">
                <CasualtyTimelineBuilder
                  segments={segments}
                  onChange={handleSegmentsChange}
                  maxMinute={maxMinute}
                  onMaxMinuteChange={handleMaxMinuteChange}
                  playheadMinute={selectedMinute}
                  onSelectMinute={setSelectedMinute}
                />
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
