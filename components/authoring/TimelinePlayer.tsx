'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/authoring/Button';
import { VitalsBar } from '@/components/authoring/VitalsBar';
import type { TimelineEntry } from '@/types/casualty';
import type { ParameterKey, TimelineSegment } from '@/components/authoring/CasualtyTimelineBuilder';

type PlayDirection = 'forward' | null;
type Speed = 1 | 2 | 4;

export type FocusParam = ParameterKey;

export const FOCUS_OPTIONS: { value: FocusParam; label: string }[] = [
  { value: 'vitals', label: 'Vital Signs' },
  { value: 'status', label: 'Status' },
  { value: 'airway', label: 'Airway' },
  { value: 'breathing', label: 'Breathing' },
  { value: 'circulation', label: 'Circulation' },
  { value: 'disability', label: 'Disability' },
  { value: 'musculoskeletal', label: 'Musculoskeletal' },
  { value: 'treatment', label: 'Treatment Actions' },
  { value: 'outcome', label: 'Outcome Notes' },
  { value: 'investigation', label: 'Investigation' },
];

const MAX_FOCUS = 3;

interface TimelinePlayerProps {
  timeline: TimelineEntry[];
  segments: TimelineSegment[];
  selectedMinute: number;
  onSelectMinute: (minute: number) => void;
  baseIntervalMs?: number;
}

export function TimelinePlayer({
  timeline,
  segments,
  selectedMinute,
  onSelectMinute,
  baseIntervalMs = 700,
}: TimelinePlayerProps) {
  const [direction, setDirection] = useState<PlayDirection>(null);
  const [speed, setSpeed] = useState<Speed>(1);
  const [isPreviewOpen, setIsPreviewOpen] = useState(true);
  // Ordered list of up to MAX_FOCUS selected parameters (priority = index order)
  const [focusParams, setFocusParams] = useState<FocusParam[]>(['vitals']);

  // Auto-advance focus list: if none of the selected params have a clip at the current minute,
  // swap the first slot to whichever param does — manual selection is otherwise preserved.
  const focusParamsRef = useRef(focusParams);
  useEffect(() => {
    focusParamsRef.current = focusParams;
  }, [focusParams]);

  useEffect(() => {
    const anySelected = focusParamsRef.current.some((param) =>
      segments.some((s) => s.paramKey === param && selectedMinute >= s.startMinute && selectedMinute <= s.endMinute)
    );
    if (!anySelected) {
      const next = FOCUS_OPTIONS.find(({ value }) =>
        segments.some((s) => s.paramKey === value && selectedMinute >= s.startMinute && selectedMinute <= s.endMinute)
      );
      if (next && !focusParamsRef.current.includes(next.value)) {
        setFocusParams([next.value]);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMinute, segments]);

  function toggleFocusParam(value: FocusParam) {
    setFocusParams((prev) => {
      if (prev.includes(value)) {
        // Deselect — but keep at least one selected
        const next = prev.filter((p) => p !== value);
        return next.length > 0 ? next : prev;
      }
      if (prev.length >= MAX_FOCUS) return prev; // already at max
      return [...prev, value];
    });
  }

  const minutes = useMemo(() => timeline.map((entry) => entry.minute), [timeline]);
  const currentIndex = minutes.indexOf(selectedMinute);
  const selectedEntry = timeline.find((entry) => entry.minute === selectedMinute);

  useEffect(() => {
    if (!direction) return undefined;
    const timer = setInterval(() => {
      const index = minutes.indexOf(selectedMinute);
      const nextIndex = index + 1;
      if (nextIndex >= minutes.length) {
        setDirection(null);
        return;
      }
      onSelectMinute(minutes[nextIndex]);
    }, baseIntervalMs / speed);
    return () => clearInterval(timer);
  }, [direction, minutes, selectedMinute, onSelectMinute, baseIntervalMs, speed]);

  function stepBy(delta: number) {
    setDirection(null);
    const nextIndex = Math.min(Math.max(currentIndex + delta, 0), minutes.length - 1);
    onSelectMinute(minutes[nextIndex]);
  }

  function toggle(target: PlayDirection) {
    setDirection((current) => (current === target ? null : target));
  }

  function jumpToStart() {
    setDirection(null);
    if (minutes.length > 0) onSelectMinute(minutes[0]);
  }

  function getClinicalLine(label: string): string {
    const prefix = `${label}:`.toLowerCase();
    const line = selectedEntry?.clinicalNotes.split('\n').find((l) => l.trim().toLowerCase().startsWith(prefix));
    return line ? line.trim().slice(prefix.length + 1).trim() : '';
  }

  function renderParamPreview(param: FocusParam) {
    if (!selectedEntry) return <p className="text-sm text-slate-400">No data at minute {selectedMinute}.</p>;
    const noData = (label: string) => <p className="text-sm text-slate-400">No {label} data at minute {selectedMinute}.</p>;

    switch (param) {
      case 'vitals':
        return <VitalsBar vitals={selectedEntry.vitals} />;
      case 'status':
        return (
          <span className={`inline-block rounded-lg px-4 py-2 text-sm font-bold tracking-wide ${
            selectedEntry.statusTag === 'CRITICAL' ? 'bg-red-100 text-red-700' :
            selectedEntry.statusTag === 'BAD' ? 'bg-amber-100 text-amber-700' :
            'bg-emerald-100 text-emerald-700'
          }`}>
            {selectedEntry.statusTag}
          </span>
        );
      case 'airway': {
        const text = getClinicalLine('Airway');
        return text ? <p className="text-sm text-slate-700 whitespace-pre-wrap">{text}</p> : noData('airway');
      }
      case 'breathing': {
        const text = getClinicalLine('Breathing');
        return text ? <p className="text-sm text-slate-700 whitespace-pre-wrap">{text}</p> : noData('breathing');
      }
      case 'circulation': {
        const text = getClinicalLine('Circulation');
        return text ? <p className="text-sm text-slate-700 whitespace-pre-wrap">{text}</p> : noData('circulation');
      }
      case 'disability': {
        const text = getClinicalLine('Disability');
        return text ? <p className="text-sm text-slate-700 whitespace-pre-wrap">{text}</p> : noData('disability');
      }
      case 'musculoskeletal': {
        const text = getClinicalLine('Musculoskeletal');
        return text ? <p className="text-sm text-slate-700 whitespace-pre-wrap">{text}</p> : noData('musculoskeletal');
      }
      case 'treatment':
        return selectedEntry.treatmentActions.length > 0 ? (
          <ul className="space-y-1">
            {selectedEntry.treatmentActions.map((action, i) => (
              <li key={i} className="text-sm text-slate-700">• {action}</li>
            ))}
          </ul>
        ) : noData('treatment actions');
      case 'outcome':
        return selectedEntry.outcomeNotes
          ? <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedEntry.outcomeNotes}</p>
          : noData('outcome');
      case 'investigation':
        return selectedEntry.investigationNotes
          ? <p className="text-sm text-slate-700 whitespace-pre-wrap">{selectedEntry.investigationNotes}</p>
          : noData('investigation');
      default:
        return null;
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Focus Parameter selector */}
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Focus parameter</p>
        {focusParams.length < MAX_FOCUS && (
          <span className="text-xs text-slate-400">({MAX_FOCUS - focusParams.length} more)</span>
        )}
        <div className="flex flex-wrap gap-1">
          {FOCUS_OPTIONS.map((opt) => {
            const priorityIndex = focusParams.indexOf(opt.value);
            const isSelected = priorityIndex !== -1;
            const isDisabled = !isSelected && focusParams.length >= MAX_FOCUS;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={isDisabled}
                onClick={() => toggleFocusParam(opt.value)}
                className={`relative rounded-full px-3 py-1 text-xs font-semibold transition ${
                  isSelected
                    ? 'bg-sky-600 text-white'
                    : isDisabled
                    ? 'cursor-not-allowed border border-slate-200 bg-white text-slate-300'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {isSelected && (
                  <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-slate-900 text-[9px] font-bold text-white leading-none">
                    {priorityIndex + 1}
                  </span>
                )}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live preview — one panel per selected focus param, stacked in priority order */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-slate-500">
            Minute {selectedMinute} of {minutes[minutes.length - 1] ?? 0}
          </span>
          <button
            type="button"
            onClick={() => setIsPreviewOpen((o) => !o)}
            className="text-xs font-semibold text-slate-400 hover:text-slate-700"
          >
            {isPreviewOpen ? '▲ Hide' : '▼ Show'}
          </button>
        </div>

        {isPreviewOpen && focusParams.map((param, index) => {
          const label = FOCUS_OPTIONS.find((o) => o.value === param)?.label ?? param;
          return (
            <div key={param} className="rounded-2xl border border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2 px-4 py-2.5">
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-sky-600 text-[9px] font-bold text-white leading-none">
                  {index + 1}
                </span>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
              </div>
              <div className="border-t border-slate-200 px-4 pb-4 pt-3">
                {renderParamPreview(param)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Playback controls */}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <Button type="button" variant="secondary" aria-label="Jump to the start of the scenario" onClick={jumpToStart}>
          &laquo; From Start
        </Button>
        <Button type="button" variant="secondary" aria-label="Step back one minute" onClick={() => stepBy(-1)}>
          &lsaquo; Back
        </Button>
        <Button
          type="button"
          variant={direction === 'forward' ? 'primary' : 'secondary'}
          aria-label={direction === 'forward' ? 'Pause' : 'Play'}
          onClick={() => toggle('forward')}
        >
          {direction === 'forward' ? 'Pause' : 'Play'}
        </Button>
        <Button type="button" variant="secondary" aria-label="Step forward one minute" onClick={() => stepBy(1)}>
          Fwd &rsaquo;
        </Button>
        <div className="ml-1 inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
          {([1, 2, 4] as Speed[]).map((option) => (
            <button
              key={option}
              type="button"
              aria-label={`Playback speed ${option}x`}
              onClick={() => setSpeed(option)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                speed === option ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {option}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
