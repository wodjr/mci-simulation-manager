'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { getCasualtyById, updateCasualty } from '@/lib/authoring/storage';
import { buildCasualtySummary } from '@/lib/authoring/summarize';
import { TimelinePlayer } from '@/components/authoring/TimelinePlayer';
import { CasualtySummaryPanel } from '@/components/authoring/CasualtySummaryPanel';
import { StatusTag } from '@/components/authoring/StatusTag';
import { Button } from '@/components/authoring/Button';
import {
  CasualtyTimelineBuilder,
  timelineToSegments,
  segmentsToTimeline,
  MIN_TIMELINE_MINUTES,
  type TimelineSegment,
} from '@/components/authoring/CasualtyTimelineBuilder';
import type { Casualty } from '@/types/casualty';

interface CasualtyDetailPageProps {
  params: { id: string };
}

type ViewTab = 'summary' | 'simulation';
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

  useEffect(() => {
    const loaded = getCasualtyById(id);
    if (loaded) {
      setCasualty(loaded);
      setSelectedMinute(loaded.timeline[0]?.minute ?? 1);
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
        </div>

        {activeTab === 'summary' && summary && <CasualtySummaryPanel summary={summary} />}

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

            <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">Timeline</h2>
                  <p className="mt-2 text-slate-600">
                    Same track view as the authoring builder — click a clip to edit it in place, or tap a clinical parameter
                    above then tap the timeline to add one.
                  </p>
                </div>
                {isDirty && (
                  <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2">
                    <span className="text-sm font-medium text-amber-800">Unsaved changes</span>
                    <Button type="button" variant="secondary" onClick={handleUndoTimeline}>
                      Undo
                    </Button>
                    <Button type="button" variant="primary" onClick={handleSaveTimeline}>
                      Save
                    </Button>
                  </div>
                )}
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

            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <TimelinePlayer timeline={activeTimeline} selectedMinute={selectedMinute} onSelectMinute={setSelectedMinute} />
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
