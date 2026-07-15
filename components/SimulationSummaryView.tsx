'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { CasualtyProfile, SimulationData, SimulationHistoryEntry } from '@/types/project';
import { deleteHistoryEntry, clearDraft, clearActiveSummaryId, getActiveSummaryId, updateHistoryEntry } from '@/lib/storage';
import { validateSimulationData } from '@/lib/validation';
import { buildSummaryText, formatParticipantName, formatSavedAt } from '@/lib/format';
import { useCasualtyProfiles } from '@/hooks/useCasualtyProfiles';
import CasualtyDetailModal from './CasualtyDetailModal';
import SimulationEditor from './SimulationEditor';

const SHARE_EMAIL = 'arimssingapore@gmail.com';

type Props = {
  entry: SimulationHistoryEntry;
};

export default function SimulationSummaryView({ entry: initialEntry }: Props) {
  const router = useRouter();
  const { casualties } = useCasualtyProfiles();
  const [currentEntry, setCurrentEntry] = useState(initialEntry);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<SimulationData | null>(null);
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [actionError, setActionError] = useState('');
  const [selectedCasualty, setSelectedCasualty] = useState<CasualtyProfile | null>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);
  const { data } = currentEntry;

  useEffect(() => {
    if (!isShareMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(event.target as Node)) {
        setIsShareMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isShareMenuOpen]);

  const handleStartNew = () => {
    clearDraft();
    clearActiveSummaryId();
    router.push('/setup');
  };

  const handleStartEdit = () => {
    setEditData(JSON.parse(JSON.stringify(data)) as SimulationData);
    setEditErrors({});
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditData(null);
    setEditErrors({});
  };

  const handleSaveEdit = async () => {
    if (!editData) return;
    const validationErrors = validateSimulationData(editData);
    setEditErrors(validationErrors);
    if (Object.keys(validationErrors).length === 0) {
      try {
        const updated = await updateHistoryEntry(currentEntry.id, editData);
        if (updated) {
          setCurrentEntry(updated);
        }
        setIsEditing(false);
        setEditData(null);
        setActionError('');
      } catch {
        setActionError('Could not save changes. Check your connection and try again.');
      }
    }
  };

  const handleDelete = async () => {
    try {
      await deleteHistoryEntry(currentEntry.id);
      if (getActiveSummaryId() === currentEntry.id) {
        clearActiveSummaryId();
      }
      router.push('/history');
    } catch {
      setActionError('Could not delete this setup. Check your connection and try again.');
    }
  };

  const handleEmailShare = () => {
    const subject = `MCI Simulation Summary - ${data.exerciseName || 'Untitled'}`;
    const body = buildSummaryText(data, casualties);
    window.location.href = `mailto:${SHARE_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setIsShareMenuOpen(false);
  };

  const handlePrintShare = () => {
    setIsShareMenuOpen(false);
    window.print();
  };

  if (isEditing && editData) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="mb-8 space-y-3">
            <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Editing setup</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Update the simulation configuration
            </h1>
            <p className="max-w-3xl text-slate-600">Make your changes below, then save to update this saved setup.</p>
          </div>
          <SimulationEditor
            data={editData}
            onChange={(updater) => setEditData((current) => (current ? updater(current) : current))}
            errors={editErrors}
            onSubmit={handleSaveEdit}
            submitLabel="Save changes"
            onCancel={handleCancelEdit}
            cancelLabel="Cancel"
          />
        </div>
      </main>
    );
  }

  const registeredParticipants = data.participants.filter(
    (participant) => participant.firstName || participant.lastName || participant.id
  );

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8 print:bg-white print:px-0 print:py-0">
      <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 print:rounded-none print:border-none print:shadow-none">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Summary</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Configuration summary</h1>
            <p className="mt-2 max-w-3xl text-slate-600">
              {currentEntry.updatedAt
                ? `Updated ${formatSavedAt(currentEntry.updatedAt)}`
                : `Saved ${formatSavedAt(currentEntry.savedAt)}`}
            </p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleStartEdit}
              className="inline-flex items-center justify-center rounded-3xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Edit setup
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Simulation details</h2>
            <dl className="mt-4 space-y-3 text-sm text-slate-700">
              <div>
                <dt className="font-semibold">Exercise name</dt>
                <dd>{data.exerciseName}</dd>
              </div>
              <div>
                <dt className="font-semibold">Date</dt>
                <dd>{data.dateOfSimulation}</dd>
              </div>
              <div>
                <dt className="font-semibold">Venue</dt>
                <dd>{data.venue}</dd>
              </div>
              <div>
                <dt className="font-semibold">Instructor</dt>
                <dd>{`${data.instructorFirstName} ${data.instructorLastName}`}</dd>
              </div>
              <div>
                <dt className="font-semibold">App version</dt>
                <dd>{data.appVersion}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Participants</h2>
            <div className="mt-4 space-y-3 text-sm text-slate-700">
              {registeredParticipants.length > 0 ? (
                registeredParticipants.map((participant, index) => (
                  <div key={index} className="rounded-3xl border border-slate-200 bg-slate-50 p-3">
                    <p className="font-semibold text-slate-900">
                      {formatParticipantName(participant) || 'Unknown participant'}
                    </p>
                    <p>ID: {participant.id || '—'}</p>
                    <p>Role: {participant.role || '—'}</p>
                  </div>
                ))
              ) : (
                <p className="text-slate-500">No participants registered.</p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Wave assignments</h2>
          <div className="mt-4 space-y-4 text-sm text-slate-700">
            {data.waves.map((wave) => (
              <div key={wave.wave} className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="font-semibold text-slate-900">{wave.wave}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {wave.selectedIds.length > 0 ? (
                    wave.selectedIds.map((id) => {
                      const casualty = casualties.find((item) => item.id === id);
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => casualty && setSelectedCasualty(casualty)}
                          className="rounded-full bg-sky-100 px-3 py-1 text-slate-800 transition hover:bg-sky-200 hover:text-sky-900"
                        >
                          {casualty?.code || id}
                        </button>
                      );
                    })
                  ) : (
                    <span className="text-slate-500">No avatars selected.</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {selectedCasualty && (
          <CasualtyDetailModal
            casualty={selectedCasualty}
            onClose={() => setSelectedCasualty(null)}
          />
        )}

        {actionError && (
          <div className="mt-6 rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 print:hidden">
            {actionError}
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3 print:hidden">
          <button
            type="button"
            onClick={handleStartNew}
            className="inline-flex items-center justify-center rounded-3xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Start a new simulation
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center justify-center rounded-3xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 shadow-sm transition hover:bg-red-50"
          >
            Delete this setup
          </button>

          <div ref={shareMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setIsShareMenuOpen((open) => !open)}
              className="inline-flex items-center justify-center rounded-3xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
            >
              Share
            </button>

            {isShareMenuOpen && (
              <div className="absolute bottom-full left-0 z-10 mb-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg">
                <button
                  type="button"
                  onClick={handleEmailShare}
                  className="block w-full rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  Email to {SHARE_EMAIL}
                </button>
                <button
                  type="button"
                  onClick={handlePrintShare}
                  className="block w-full rounded-xl px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-50"
                >
                  Print / Save as PDF
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
