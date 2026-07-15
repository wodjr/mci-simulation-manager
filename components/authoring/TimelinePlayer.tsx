'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/authoring/Button';
import { VitalsBar } from '@/components/authoring/VitalsBar';
import type { TimelineEntry } from '@/types/casualty';

type PlayDirection = 'forward' | null;
type Speed = 1 | 2 | 4;

interface TimelinePlayerProps {
  timeline: TimelineEntry[];
  selectedMinute: number;
  onSelectMinute: (minute: number) => void;
  baseIntervalMs?: number;
}

export function TimelinePlayer({ timeline, selectedMinute, onSelectMinute, baseIntervalMs = 700 }: TimelinePlayerProps) {
  const [direction, setDirection] = useState<PlayDirection>(null);
  const [speed, setSpeed] = useState<Speed>(1);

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

  return (
    <div className="flex flex-col gap-4">
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Vital signs</p>
          <span className="text-sm font-medium text-slate-500">
            Minute {selectedMinute} of {minutes[minutes.length - 1] ?? 0}
          </span>
        </div>
        <div className="mt-2">
          <VitalsBar vitals={selectedEntry?.vitals ?? {}} />
        </div>
      </div>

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
