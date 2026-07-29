'use client';

import { useEffect, useRef, useState } from 'react';
import type { StatusTag, TimelineEntry, TimelineVitals } from '@/types/casualty';

// An iMovie-style timeline: each clinical parameter has its own track, and a placed value is a
// clip spanning [startMinute, endMinute] rather than a single minute. Dragging a clip's right
// edge stretches how long that value holds — matching the real workbook's "carry forward until
// the next stated value" semantics — instead of re-entering the same value minute by minute.
export type ParameterKey =
  | 'status'
  | 'vitals'
  | 'airway'
  | 'breathing'
  | 'circulation'
  | 'disability'
  | 'musculoskeletal'
  | 'treatment'
  | 'outcome'
  | 'investigation';

export interface TimelineSegment {
  id: string;
  paramKey: ParameterKey;
  startMinute: number;
  endMinute: number; // inclusive
  statusTag: StatusTag;
  hr: string;
  bp: string;
  rr: string;
  spo2: string;
  temp: string;
  gcs: string;
  glucose: string;
  airway: string;
  breathing: string;
  circulation: string;
  disability: string;
  musculoskeletal: string;
  treatmentActionsText: string;
  outcomeNotes: string;
  investigationNotes: string;
}

let idCounter = 0;
function nextId(paramKey: ParameterKey): string {
  idCounter += 1;
  return `${paramKey}-${idCounter}`;
}

function createSegment(paramKey: ParameterKey, startMinute: number, endMinute: number): TimelineSegment {
  return {
    id: nextId(paramKey),
    paramKey,
    startMinute,
    endMinute,
    statusTag: 'GOOD',
    hr: '',
    bp: '',
    rr: '',
    spo2: '',
    temp: '',
    gcs: '',
    glucose: '',
    airway: '',
    breathing: '',
    circulation: '',
    disability: '',
    musculoskeletal: '',
    treatmentActionsText: '',
    outcomeNotes: '',
    investigationNotes: '',
  };
}

// Expand tracks-of-clips into a dense per-minute TimelineEntry[] for saving — every minute in
// range gets whichever segment currently covers it, matching how imported scenarios already work.
export function segmentsToTimeline(segments: TimelineSegment[], maxMinute: number): TimelineEntry[] {
  const findSegment = (paramKey: ParameterKey, minute: number) =>
    segments.find((s) => s.paramKey === paramKey && minute >= s.startMinute && minute <= s.endMinute);

  return Array.from({ length: maxMinute + 1 }, (_, minute) => {
    const statusSeg = findSegment('status', minute);
    const vitalsSeg = findSegment('vitals', minute);
    const airwaySeg = findSegment('airway', minute);
    const breathingSeg = findSegment('breathing', minute);
    const circulationSeg = findSegment('circulation', minute);
    const disabilitySeg = findSegment('disability', minute);
    const musculoskeletalSeg = findSegment('musculoskeletal', minute);
    const treatmentSeg = findSegment('treatment', minute);
    const outcomeSeg = findSegment('outcome', minute);
    const investigationSeg = findSegment('investigation', minute);

    const vitals: TimelineVitals = vitalsSeg
      ? {
          hr: vitalsSeg.hr ? Number(vitalsSeg.hr) : undefined,
          bp: vitalsSeg.bp.trim() || undefined,
          rr: vitalsSeg.rr ? Number(vitalsSeg.rr) : undefined,
          spo2: vitalsSeg.spo2 ? Number(vitalsSeg.spo2) : undefined,
          temp: vitalsSeg.temp ? Number(vitalsSeg.temp) : undefined,
          gcs: vitalsSeg.gcs ? Number(vitalsSeg.gcs) : undefined,
          glucose: vitalsSeg.glucose ? Number(vitalsSeg.glucose) : undefined,
        }
      : {};

    const clinicalNotes = [
      airwaySeg?.airway.trim() && `Airway: ${airwaySeg.airway.trim()}`,
      breathingSeg?.breathing.trim() && `Breathing: ${breathingSeg.breathing.trim()}`,
      circulationSeg?.circulation.trim() && `Circulation: ${circulationSeg.circulation.trim()}`,
      disabilitySeg?.disability.trim() && `Disability: ${disabilitySeg.disability.trim()}`,
      musculoskeletalSeg?.musculoskeletal.trim() && `Musculoskeletal: ${musculoskeletalSeg.musculoskeletal.trim()}`,
    ]
      .filter((line): line is string => Boolean(line))
      .join('\n');

    const treatmentActions = treatmentSeg
      ? treatmentSeg.treatmentActionsText
          .split('\n')
          .map((action) => action.trim())
          .filter(Boolean)
      : [];

    return {
      minute,
      statusTag: statusSeg?.statusTag ?? 'GOOD',
      vitals,
      clinicalNotes,
      treatmentActions,
      outcomeNotes: outcomeSeg?.outcomeNotes.trim() ?? '',
      investigationNotes: investigationSeg?.investigationNotes.trim() ?? '',
    };
  });
}

function extractClinicalLine(clinicalNotes: string, label: string): string {
  const prefix = `${label}:`.toLowerCase();
  const line = clinicalNotes.split('\n').find((l) => l.trim().toLowerCase().startsWith(prefix));
  return line ? line.trim().slice(prefix.length).trim() : '';
}

// Groups consecutive minutes sharing the same value for a track into a single run, holding
// that run's start entry as the representative value. A run ends either where the value
// changes or where it goes empty; the run's end extends up to the minute before whichever
// comes next, matching the "holds until stated otherwise" semantics used everywhere else.
function buildRuns(
  sorted: TimelineEntry[],
  maxMinute: number,
  paramKey: ParameterKey,
  signature: (entry: TimelineEntry) => string,
  apply: (segment: TimelineSegment, entry: TimelineEntry) => void
): TimelineSegment[] {
  const runs: TimelineSegment[] = [];
  const endMinuteFor = (index: number) => (index + 1 < sorted.length ? sorted[index + 1].minute - 1 : maxMinute);

  let runStartIndex = -1;
  let runSignature = '';

  function closeRun(endIndex: number) {
    if (runStartIndex === -1) return;
    const segment = createSegment(paramKey, sorted[runStartIndex].minute, endMinuteFor(endIndex));
    apply(segment, sorted[runStartIndex]);
    runs.push(segment);
    runStartIndex = -1;
  }

  for (let i = 0; i < sorted.length; i += 1) {
    const signatureValue = signature(sorted[i]);
    if (signatureValue === '') {
      closeRun(i - 1);
      continue;
    }
    if (signatureValue !== runSignature) {
      closeRun(i - 1);
      runStartIndex = i;
      runSignature = signatureValue;
    }
  }
  closeRun(sorted.length - 1);

  return runs;
}

// Inverse of segmentsToTimeline: reconstructs editable clip segments from a saved timeline so
// the same track-based builder UI can be reused to view and edit an already-saved scenario.
export function timelineToSegments(timeline: TimelineEntry[]): TimelineSegment[] {
  if (timeline.length === 0) return [];
  const sorted = [...timeline].sort((a, b) => a.minute - b.minute);
  const maxMinute = sorted[sorted.length - 1].minute;
  const segments: TimelineSegment[] = [];

  segments.push(
    ...buildRuns(
      sorted,
      maxMinute,
      'status',
      (entry) => entry.statusTag,
      (segment, entry) => {
        segment.statusTag = entry.statusTag;
      }
    )
  );

  segments.push(
    ...buildRuns(
      sorted,
      maxMinute,
      'vitals',
      (entry) => {
        const v = entry.vitals;
        const hasValue =
          v.hr !== undefined || Boolean(v.bp) || v.rr !== undefined || v.spo2 !== undefined || v.temp !== undefined || v.gcs !== undefined || v.glucose !== undefined;
        return hasValue ? JSON.stringify(v) : '';
      },
      (segment, entry) => {
        segment.hr = entry.vitals.hr !== undefined ? String(entry.vitals.hr) : '';
        segment.bp = entry.vitals.bp ?? '';
        segment.rr = entry.vitals.rr !== undefined ? String(entry.vitals.rr) : '';
        segment.spo2 = entry.vitals.spo2 !== undefined ? String(entry.vitals.spo2) : '';
        segment.temp = entry.vitals.temp !== undefined ? String(entry.vitals.temp) : '';
        segment.gcs = entry.vitals.gcs !== undefined ? String(entry.vitals.gcs) : '';
        segment.glucose = entry.vitals.glucose !== undefined ? String(entry.vitals.glucose) : '';
      }
    )
  );

  const clinicalTracks: Array<['airway' | 'breathing' | 'circulation' | 'disability' | 'musculoskeletal', string]> = [
    ['airway', 'Airway'],
    ['breathing', 'Breathing'],
    ['circulation', 'Circulation'],
    ['disability', 'Disability'],
    ['musculoskeletal', 'Musculoskeletal'],
  ];
  for (const [key, label] of clinicalTracks) {
    segments.push(
      ...buildRuns(
        sorted,
        maxMinute,
        key,
        (entry) => extractClinicalLine(entry.clinicalNotes, label),
        (segment, entry) => {
          segment[key] = extractClinicalLine(entry.clinicalNotes, label);
        }
      )
    );
  }

  segments.push(
    ...buildRuns(
      sorted,
      maxMinute,
      'treatment',
      (entry) => entry.treatmentActions.join('\n'),
      (segment, entry) => {
        segment.treatmentActionsText = entry.treatmentActions.join('\n');
      }
    )
  );

  segments.push(
    ...buildRuns(
      sorted,
      maxMinute,
      'outcome',
      (entry) => entry.outcomeNotes.trim(),
      (segment, entry) => {
        segment.outcomeNotes = entry.outcomeNotes;
      }
    )
  );

  segments.push(
    ...buildRuns(
      sorted,
      maxMinute,
      'investigation',
      (entry) => entry.investigationNotes.trim(),
      (segment, entry) => {
        segment.investigationNotes = entry.investigationNotes;
      }
    )
  );

  return segments;
}

interface TrackDef {
  key: ParameterKey;
  label: string;
  hint: string;
  chipClass: string;
  clipClass: string;
}

const TRACKS: TrackDef[] = [
  { key: 'status', label: 'Status', hint: 'GOOD / BAD / CRITICAL', chipClass: 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200', clipClass: 'bg-slate-600 text-white' },
  {
    key: 'vitals',
    label: 'Vital Signs',
    hint: 'HR, BP, RR, SpO2, Temp, GCS, Glucose',
    chipClass: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100',
    clipClass: 'bg-rose-400 text-rose-950',
  },
  { key: 'airway', label: 'Airway', hint: 'Patency, obstruction', chipClass: 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100', clipClass: 'bg-sky-400 text-sky-950' },
  {
    key: 'breathing',
    label: 'Breathing',
    hint: 'Chest, effort, air entry',
    chipClass: 'border-cyan-200 bg-cyan-50 text-cyan-800 hover:bg-cyan-100',
    clipClass: 'bg-cyan-400 text-cyan-950',
  },
  {
    key: 'circulation',
    label: 'Circulation',
    hint: 'Bleeding, perfusion, shock',
    chipClass: 'border-red-200 bg-red-50 text-red-800 hover:bg-red-100',
    clipClass: 'bg-red-400 text-red-950',
  },
  {
    key: 'disability',
    label: 'Disability',
    hint: 'Consciousness, GCS narrative',
    chipClass: 'border-purple-200 bg-purple-50 text-purple-800 hover:bg-purple-100',
    clipClass: 'bg-purple-400 text-purple-950',
  },
  {
    key: 'musculoskeletal',
    label: 'Musculoskeletal',
    hint: 'Fractures, wounds',
    chipClass: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
    clipClass: 'bg-amber-400 text-amber-950',
  },
  {
    key: 'treatment',
    label: 'Treatment',
    hint: 'Expected action / intervention',
    chipClass: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
    clipClass: 'bg-emerald-400 text-emerald-950',
  },
  {
    key: 'outcome',
    label: 'Outcome',
    hint: 'Probable outcome if untreated',
    chipClass: 'border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100',
    clipClass: 'bg-orange-400 text-orange-950',
  },
  {
    key: 'investigation',
    label: 'Investigations',
    hint: 'Labs, imaging, results',
    chipClass: 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100',
    clipClass: 'bg-indigo-400 text-indigo-950',
  },
];

const DRAG_MIME = 'application/x-mci-parameter';
export const MIN_TIMELINE_MINUTES = 15;
const DEFAULT_CLIP_MINUTES = 5;

const ZOOM_LEVELS = [16, 24, 32, 48, 64] as const;
type ZoomLevel = (typeof ZOOM_LEVELS)[number];
const DEFAULT_ZOOM: ZoomLevel = 32;

function clampEndMinute(segments: TimelineSegment[], segment: TimelineSegment, proposedEnd: number, maxMinute: number): number {
  const nextOnTrack = segments
    .filter((s) => s.paramKey === segment.paramKey && s.id !== segment.id && s.startMinute > segment.startMinute)
    .sort((a, b) => a.startMinute - b.startMinute)[0];
  const upperBound = nextOnTrack ? nextOnTrack.startMinute - 1 : maxMinute;
  return Math.max(segment.startMinute, Math.min(proposedEnd, upperBound));
}

// Moving a clip shifts both edges by the same amount, clamped so it can't be dragged past its
// neighbors on the same track (or off either end of the timeline) — like sliding a clip along an
// iMovie track without resizing it.
function clampMove(
  segments: TimelineSegment[],
  segment: TimelineSegment,
  originalStart: number,
  originalEnd: number,
  deltaMinutes: number,
  maxMinute: number
): { startMinute: number; endMinute: number } {
  const sameTrack = segments.filter((s) => s.paramKey === segment.paramKey && s.id !== segment.id);
  const prev = sameTrack.filter((s) => s.endMinute < originalStart).sort((a, b) => b.endMinute - a.endMinute)[0];
  const next = sameTrack.filter((s) => s.startMinute > originalEnd).sort((a, b) => a.startMinute - b.startMinute)[0];
  const lowerBound = prev ? prev.endMinute + 1 : 0;
  const duration = originalEnd - originalStart;
  const upperBound = (next ? next.startMinute - 1 : maxMinute) - duration;

  const proposedStart = originalStart + deltaMinutes;
  const startMinute = Math.max(lowerBound, Math.min(proposedStart, upperBound));
  return { startMinute, endMinute: startMinute + duration };
}

interface CasualtyTimelineBuilderProps {
  segments: TimelineSegment[];
  onChange: (segments: TimelineSegment[]) => void;
  maxMinute: number;
  onMaxMinuteChange: (maxMinute: number) => void;
  playheadMinute?: number;
  onSelectMinute?: (minute: number) => void;
  focusParam?: ParameterKey | null;
}

export function CasualtyTimelineBuilder({
  segments,
  onChange,
  maxMinute,
  onMaxMinuteChange,
  playheadMinute,
  onSelectMinute,
  focusParam,
}: CasualtyTimelineBuilderProps) {
  const [selectedChip, setSelectedChip] = useState<ParameterKey | null>(null);
  const [isParamsOpen, setIsParamsOpen] = useState(false);
  const [activeSegmentId, setActiveSegmentId] = useState<string | null>(null);
  const [dragOverTrack, setDragOverTrack] = useState<ParameterKey | null>(null);
  const [isEmptyDropTarget, setIsEmptyDropTarget] = useState(false);
  const [zoom, setZoom] = useState<ZoomLevel>(DEFAULT_ZOOM);
  const tracksRef = useRef<HTMLDivElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);

  const pxPerMinute = zoom;
  const zoomIndex = ZOOM_LEVELS.indexOf(zoom);
  const canZoomIn = zoomIndex < ZOOM_LEVELS.length - 1;
  const canZoomOut = zoomIndex > 0;

  useEffect(() => {
    if (playheadMinute === undefined || !tracksRef.current) return;
    const container = tracksRef.current.parentElement as HTMLDivElement | null;
    if (!container) return;
    const targetScrollLeft = playheadMinute * pxPerMinute - container.clientWidth / 2;
    container.scrollLeft = Math.max(0, targetScrollLeft);
  }, [playheadMinute, pxPerMinute]);

  // When the playhead moves, update the active clip to whichever clip on the
  // same track now covers the current minute — so the editor panel follows the timeline.
  useEffect(() => {
    if (playheadMinute === undefined || activeSegmentId === null) return;
    setActiveSegmentId((currentId) => {
      const currentSegment = segments.find((s) => s.id === currentId);
      if (!currentSegment) return currentId;
      // Already covers this minute — no change needed
      if (playheadMinute >= currentSegment.startMinute && playheadMinute <= currentSegment.endMinute) return currentId;
      // Find the next clip on the same track that covers this minute
      const next = segments.find(
        (s) => s.paramKey === currentSegment.paramKey && playheadMinute >= s.startMinute && playheadMinute <= s.endMinute
      );
      return next ? next.id : currentId;
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playheadMinute]);

  const activeSegment = segments.find((s) => s.id === activeSegmentId) ?? null;
  const activeTrackDef = activeSegment ? TRACKS.find((t) => t.key === activeSegment.paramKey) : undefined;

  function updateSegment(id: string, patch: Partial<TimelineSegment>) {
    onChange(segments.map((segment) => (segment.id === id ? { ...segment, ...patch } : segment)));
  }

  function removeSegment(id: string) {
    onChange(segments.filter((segment) => segment.id !== id));
    setActiveSegmentId((current) => (current === id ? null : current));
  }

  function minuteFromClientX(clientX: number): number {
    const rect = tracksRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const scrollLeft = tracksRef.current?.scrollLeft ?? 0;
    const offsetX = clientX - rect.left + scrollLeft;
    return Math.max(0, Math.min(Math.round(offsetX / pxPerMinute), maxMinute));
  }

  // Placing a new clip at `startMinute` on `paramKey`'s track: trim whichever existing clip
  // currently covers that minute so the new one starts cleanly, then give the new clip a short
  // default span (5 minutes, or less if something else on the track is already closer than
  // that) — the author stretches it longer themselves via the resize handle if the value
  // actually holds for longer, rather than every new clip defaulting to "holds forever."
  function placeParam(paramKey: ParameterKey, startMinute: number) {
    const trackSegments = segments.filter((s) => s.paramKey === paramKey);
    const covering = trackSegments.find((s) => startMinute >= s.startMinute && startMinute <= s.endMinute);
    const next = trackSegments
      .filter((s) => s.startMinute > startMinute && s.id !== covering?.id)
      .sort((a, b) => a.startMinute - b.startMinute)[0];

    let nextSegments = segments;
    if (covering) {
      if (covering.startMinute === startMinute) {
        // Replacing a clip that starts at exactly this minute — just remove it, the new one takes its place.
        nextSegments = nextSegments.filter((s) => s.id !== covering.id);
      } else {
        nextSegments = nextSegments.map((s) => (s.id === covering.id ? { ...s, endMinute: startMinute - 1 } : s));
      }
    }

    const desiredEnd = startMinute + DEFAULT_CLIP_MINUTES - 1;
    const upperLimit = Math.min(next ? next.startMinute - 1 : maxMinute, maxMinute);
    const endMinute = Math.min(desiredEnd, upperLimit);
    const created = createSegment(paramKey, startMinute, Math.max(startMinute, endMinute));
    onChange([...nextSegments, created]);
    setActiveSegmentId(created.id);
    setSelectedChip(null);
  }

  function handleResizeStart(event: React.PointerEvent<HTMLDivElement>, segment: TimelineSegment) {
    event.stopPropagation();
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const startEnd = segment.endMinute;

    function onMove(moveEvent: PointerEvent) {
      const deltaMinutes = Math.round((moveEvent.clientX - startX) / pxPerMinute);
      const proposed = startEnd + deltaMinutes;
      updateSegment(segment.id, { endMinute: clampEndMinute(segments, segment, proposed, maxMinute) });
    }
    function onUp(upEvent: PointerEvent) {
      handle.releasePointerCapture(upEvent.pointerId);
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
    }
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
  }

  // Dragging the body of a clip slides it left/right along its track. A small movement
  // threshold distinguishes this from a plain click-to-edit, so tapping a clip still opens its
  // editor when the pointer doesn't actually move.
  function handleMoveStart(event: React.PointerEvent<HTMLDivElement>, segment: TimelineSegment) {
    const clip = event.currentTarget;
    clip.setPointerCapture(event.pointerId);
    const startX = event.clientX;
    const originalStart = segment.startMinute;
    const originalEnd = segment.endMinute;
    let dragged = false;

    function onMove(moveEvent: PointerEvent) {
      const deltaPx = moveEvent.clientX - startX;
      if (Math.abs(deltaPx) > 4) dragged = true;
      if (!dragged) return;
      const deltaMinutes = Math.round(deltaPx / pxPerMinute);
      const next = clampMove(segments, segment, originalStart, originalEnd, deltaMinutes, maxMinute);
      updateSegment(segment.id, next);
    }
    function onUp(upEvent: PointerEvent) {
      clip.releasePointerCapture(upEvent.pointerId);
      clip.removeEventListener('pointermove', onMove);
      clip.removeEventListener('pointerup', onUp);
      if (dragged) return;
      // A chip is armed for tap-to-place (mobile fallback): treat tapping an existing clip the
      // same as tapping bare track space, so placing a new parameter still works even when
      // every track happens to already be covered edge-to-edge by a clip.
      if (selectedChip) placeParam(selectedChip, minuteFromClientX(upEvent.clientX));
      else setActiveSegmentId(segment.id);
    }
    clip.addEventListener('pointermove', onMove);
    clip.addEventListener('pointerup', onUp);
  }

  const rulerMinutes = Array.from({ length: maxMinute + 1 }, (_, i) => i);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-slate-50">
        <button
          type="button"
          onClick={() => setIsParamsOpen((o) => !o)}
          className="flex w-full items-center justify-between px-4 py-3 text-left"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Clinical parameters
          </p>
          <span className="text-xs font-semibold text-slate-400">
            {isParamsOpen ? '▲ Collapse' : '▼ Edit parameters'}
          </span>
        </button>
        {isParamsOpen && (
          <div className="border-t border-slate-200 px-4 pb-4 pt-3">
            <p className="text-xs text-slate-500">Drag onto the timeline, or tap one then tap where it should start.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
              {TRACKS.map((track) => (
                <div
                  key={track.key}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData(DRAG_MIME, track.key);
                    event.dataTransfer.effectAllowed = 'copy';
                  }}
                  onClick={() => setSelectedChip((current) => (current === track.key ? null : track.key))}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') setSelectedChip((current) => (current === track.key ? null : track.key));
                  }}
                  className={`cursor-grab select-none rounded-2xl border px-3 py-2.5 text-xs font-semibold transition active:cursor-grabbing ${track.chipClass} ${
                    selectedChip === track.key ? 'ring-2 ring-slate-900' : ''
                  }`}
                >
                  <p className="break-words">{track.label}</p>
                  <p className="mt-1 break-words text-[11px] font-normal opacity-70">{track.hint}</p>
                </div>
              ))}
            </div>
            {selectedChip && (
              <p className="mt-2 text-xs font-medium text-slate-500">
                {TRACKS.find((t) => t.key === selectedChip)?.label} selected — tap a point on the timeline below to start it there.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Timeline</p>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
              <button
                type="button"
                onClick={() => canZoomOut && setZoom(ZOOM_LEVELS[zoomIndex - 1])}
                disabled={!canZoomOut}
                aria-label="Zoom out"
                className="px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 rounded-l-lg border-r border-slate-200"
              >
                −
              </button>
              <span className="px-3 py-1.5 text-xs font-semibold text-slate-500 select-none">
                {Math.round((zoom / DEFAULT_ZOOM) * 100)}%
              </span>
              <button
                type="button"
                onClick={() => canZoomIn && setZoom(ZOOM_LEVELS[zoomIndex + 1])}
                disabled={!canZoomIn}
                aria-label="Zoom in"
                className="px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 rounded-r-lg border-l border-slate-200"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={() => onMaxMinuteChange(maxMinute + 5)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              + 5 min
            </button>
          </div>
        </div>

        <div className="mt-3 max-h-[480px] overflow-y-auto overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <div className="relative" style={{ width: (maxMinute + 1) * pxPerMinute + 8 }}>
            {playheadMinute !== undefined && (
              <div
                ref={playheadRef}
                className="pointer-events-none absolute top-0 z-10 h-full w-0.5 bg-indigo-600"
                style={{ left: playheadMinute * pxPerMinute }}
              />
            )}
            {/* Ruler */}
            <div
              className="relative h-6 border-b border-slate-200 bg-slate-50 sticky top-0 z-10"
              onClick={(event) => onSelectMinute?.(minuteFromClientX(event.clientX))}
            >
              {rulerMinutes.map((m) => {
                // At low zoom levels skip labels that would overlap — keep every minute tick
                // but only render the text when there is at least 20 px of space per step.
                const step = pxPerMinute >= 20 ? 1 : pxPerMinute >= 10 ? 2 : 5;
                const showLabel = m % step === 0;
                return (
                  <span key={m} className="absolute top-0 flex flex-col items-start" style={{ left: m * pxPerMinute }}>
                    {/* tick mark */}
                    <span className="inline-block w-px bg-slate-300" style={{ height: showLabel ? 6 : 3 }} />
                    {/* label */}
                    {showLabel && (
                      <span className="text-[10px] font-semibold leading-none text-slate-400" style={{ marginLeft: 2 }}>
                        {m}m
                      </span>
                    )}
                  </span>
                );
              })}
            </div>

            {activeSegment && activeTrackDef && (
              <div className="sticky top-6 left-0 z-10 border-b border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">
                    {activeTrackDef.label} — minute {activeSegment.startMinute} to {activeSegment.endMinute}
                  </p>
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-slate-600">
                      From{' '}
                      <input
                        type="number"
                        value={activeSegment.startMinute}
                        min={0}
                        max={activeSegment.endMinute}
                        onChange={(event) =>
                          updateSegment(activeSegment.id, { startMinute: Math.min(Number(event.target.value), activeSegment.endMinute) })
                        }
                        className="ml-1 w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                      />
                    </label>
                    <label className="text-xs font-medium text-slate-600">
                      To{' '}
                      <input
                        type="number"
                        value={activeSegment.endMinute}
                        min={activeSegment.startMinute}
                        max={maxMinute}
                        onChange={(event) =>
                          updateSegment(activeSegment.id, {
                            endMinute: clampEndMinute(segments, activeSegment, Number(event.target.value), maxMinute),
                          })
                        }
                        className="ml-1 w-16 rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                      />
                    </label>
                    <button type="button" onClick={() => setActiveSegmentId(null)} className="text-sm font-semibold text-slate-500 hover:text-slate-900">
                      Done
                    </button>
                  </div>
                </div>
                <div className="mt-4">
                  {activeSegment.paramKey === 'status' && (
                    <label className="block text-xs font-medium text-slate-700">
                      Status
                      <select
                        value={activeSegment.statusTag}
                        onChange={(event) => updateSegment(activeSegment.id, { statusTag: event.target.value as StatusTag })}
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
                      >
                        <option value="GOOD">GOOD</option>
                        <option value="BAD">BAD</option>
                        <option value="CRITICAL">CRITICAL</option>
                      </select>
                    </label>
                  )}
                  {activeSegment.paramKey === 'vitals' && (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <NumberField label="HR (bpm)" value={activeSegment.hr} onChange={(v) => updateSegment(activeSegment.id, { hr: v })} />
                      <TextField label="BP (mmHg)" placeholder="100/60" value={activeSegment.bp} onChange={(v) => updateSegment(activeSegment.id, { bp: v })} />
                      <NumberField label="RR (/min)" value={activeSegment.rr} onChange={(v) => updateSegment(activeSegment.id, { rr: v })} />
                      <NumberField label="SpO2 (%)" value={activeSegment.spo2} onChange={(v) => updateSegment(activeSegment.id, { spo2: v })} />
                      <NumberField label="Temp (°C)" value={activeSegment.temp} onChange={(v) => updateSegment(activeSegment.id, { temp: v })} />
                      <NumberField label="GCS (/15)" value={activeSegment.gcs} onChange={(v) => updateSegment(activeSegment.id, { gcs: v })} />
                      <NumberField label="Glucose (mmol/L)" value={activeSegment.glucose} onChange={(v) => updateSegment(activeSegment.id, { glucose: v })} />
                    </div>
                  )}
                  {activeSegment.paramKey === 'airway' && (
                    <TextAreaField label="Airway" value={activeSegment.airway} onChange={(v) => updateSegment(activeSegment.id, { airway: v })} />
                  )}
                  {activeSegment.paramKey === 'breathing' && (
                    <TextAreaField label="Breathing" value={activeSegment.breathing} onChange={(v) => updateSegment(activeSegment.id, { breathing: v })} />
                  )}
                  {activeSegment.paramKey === 'circulation' && (
                    <TextAreaField label="Circulation" value={activeSegment.circulation} onChange={(v) => updateSegment(activeSegment.id, { circulation: v })} />
                  )}
                  {activeSegment.paramKey === 'disability' && (
                    <TextAreaField
                      label="Disability (incl. GCS)"
                      value={activeSegment.disability}
                      onChange={(v) => updateSegment(activeSegment.id, { disability: v })}
                    />
                  )}
                  {activeSegment.paramKey === 'musculoskeletal' && (
                    <TextAreaField
                      label="Musculoskeletal"
                      value={activeSegment.musculoskeletal}
                      onChange={(v) => updateSegment(activeSegment.id, { musculoskeletal: v })}
                    />
                  )}
                  {activeSegment.paramKey === 'treatment' && (
                    <TextAreaField
                      label="Expected treatment / acute intervention (one action per line)"
                      rows={4}
                      value={activeSegment.treatmentActionsText}
                      onChange={(v) => updateSegment(activeSegment.id, { treatmentActionsText: v })}
                    />
                  )}
                  {activeSegment.paramKey === 'outcome' && (
                    <TextAreaField
                      label="Probable outcome if not treated"
                      value={activeSegment.outcomeNotes}
                      onChange={(v) => updateSegment(activeSegment.id, { outcomeNotes: v })}
                    />
                  )}
                  {activeSegment.paramKey === 'investigation' && (
                    <TextAreaField
                      label="Investigation results / lab orders"
                      value={activeSegment.investigationNotes}
                      onChange={(v) => updateSegment(activeSegment.id, { investigationNotes: v })}
                    />
                  )}
                </div>
              </div>
            )}

            <div ref={tracksRef}>
              {segments.length === 0 && (
                <div
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsEmptyDropTarget(true);
                  }}
                  onDragLeave={() => setIsEmptyDropTarget(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    const paramKey = event.dataTransfer.getData(DRAG_MIME) as ParameterKey;
                    if (paramKey) placeParam(paramKey, minuteFromClientX(event.clientX));
                    setIsEmptyDropTarget(false);
                  }}
                  onClick={(event) => {
                    if (selectedChip) placeParam(selectedChip, minuteFromClientX(event.clientX));
                    else onSelectMinute?.(minuteFromClientX(event.clientX));
                  }}
                  className={`flex h-11 items-center justify-center border-b border-dashed border-slate-200 text-xs text-slate-400 ${
                    isEmptyDropTarget ? 'bg-slate-50' : ''
                  } ${selectedChip || onSelectMinute ? 'cursor-pointer' : ''}`}
                >
                  Drag or tap a clinical parameter above to start the timeline
                </div>
              )}
              {TRACKS.filter((track) => segments.some((s) => s.paramKey === track.key)).map((track) => {
                const trackSegments = segments.filter((s) => s.paramKey === track.key);
                return (
                  <div
                    key={track.key}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setDragOverTrack(track.key);
                    }}
                    onDragLeave={() => setDragOverTrack((current) => (current === track.key ? null : current))}
                    onDrop={(event) => {
                      event.preventDefault();
                      const paramKey = event.dataTransfer.getData(DRAG_MIME) as ParameterKey;
                      if (paramKey) placeParam(paramKey, minuteFromClientX(event.clientX));
                      setDragOverTrack(null);
                    }}
                    onClick={(event) => {
                      if (selectedChip) placeParam(selectedChip, minuteFromClientX(event.clientX));
                      else onSelectMinute?.(minuteFromClientX(event.clientX));
                    }}
                    className={`relative flex h-11 items-center border-b border-slate-100 last:border-b-0 ${
                      dragOverTrack === track.key ? 'bg-slate-50' : ''
                    } ${selectedChip || onSelectMinute ? 'cursor-pointer' : ''}`}
                  >
                    <span className="pointer-events-none absolute left-1 top-1 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                      {track.label}
                    </span>
                    {trackSegments.map((segment) => (
                      <div
                        key={segment.id}
                        onPointerDown={(event) => {
                          event.stopPropagation();
                          handleMoveStart(event, segment);
                        }}
                        className={`absolute top-1.5 flex h-8 cursor-grab touch-none items-center overflow-hidden rounded-lg px-2 text-xs font-semibold shadow-sm active:cursor-grabbing ${track.clipClass} ${
                          activeSegmentId === segment.id ? 'ring-2 ring-slate-900' : ''
                        }`}
                        style={{
                          left: segment.startMinute * pxPerMinute,
                          width: Math.max(1, segment.endMinute - segment.startMinute + 1) * pxPerMinute - 2,
                        }}
                      >
                        <span className="truncate">{track.label}</span>
                        <button
                          type="button"
                          onPointerDown={(event) => event.stopPropagation()}
                          onClick={(event) => {
                            event.stopPropagation();
                            removeSegment(segment.id);
                          }}
                          aria-label={`Remove ${track.label} clip`}
                          className="ml-auto shrink-0 rounded px-1 text-[11px] font-bold opacity-70 hover:bg-black/10 hover:opacity-100"
                        >
                          &times;
                        </button>
                        <div
                          onPointerDown={(event) => handleResizeStart(event, segment)}
                          className="absolute right-0 top-0 h-full w-2 touch-none cursor-ew-resize bg-black/10 hover:bg-black/20"
                          aria-hidden="true"
                        />
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Drag a clip&apos;s right edge to stretch how long it holds, or drag its body to slide it earlier or later. Placing a new
          clip trims whatever was already there.
        </p>
      </div>

    </div>
  );
}

// The builder opens with no tracks at all — every parameter, including Status, stays hidden
// until the author drags or taps it onto the timeline. Minutes with no Status clip default to
// GOOD (see segmentsToTimeline), so an empty start is safe, not just uncluttered.
export function createInitialSegments(): TimelineSegment[] {
  return [];
}

function NumberField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-xs font-medium text-slate-700">
      {label}
      <input
        type="number"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
      />
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block text-xs font-medium text-slate-700">
      {label}
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
}) {
  return (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
      />
    </label>
  );
}
