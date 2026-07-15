'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { SimulationHistoryEntry } from '@/types/project';
import { getHistory, deleteHistoryEntry, clearHistory } from '@/lib/storage';
import { formatSavedAt } from '@/lib/format';

export default function HistoryPage() {
  const [history, setHistory] = useState<SimulationHistoryEntry[] | null>(null);

  useEffect(() => {
    getHistory()
      .then(setHistory)
      .catch(() => setHistory([]));
  }, []);

  const handleDelete = async (id: string) => {
    await deleteHistoryEntry(id);
    setHistory(await getHistory());
  };

  const handleClearAll = async () => {
    await clearHistory();
    setHistory([]);
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-sky-600">History</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Setup library</h1>
            <p className="mt-2 max-w-3xl text-slate-600">
              Every completed simulation setup saved in this browser. Select one to review, share, or edit it.
            </p>
          </div>
          {history && history.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex items-center justify-center rounded-3xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 shadow-sm transition hover:bg-red-50"
            >
              Clear all history
            </button>
          )}
        </div>

        {!history || history.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-slate-600">No completed setups saved yet.</p>
            <Link
              href="/setup"
              className="mt-4 inline-flex items-center justify-center rounded-3xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
            >
              Start a setup
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((entry) => {
              const participantCount = entry.data.participants.filter(
                (participant) => participant.firstName || participant.lastName || participant.id
              ).length;
              const avatarCount = entry.data.waves.reduce((sum, wave) => sum + wave.selectedIds.length, 0);

              return (
                <div
                  key={entry.id}
                  className="flex flex-col gap-4 rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      {entry.updatedAt ? `Updated ${formatSavedAt(entry.updatedAt)}` : `Saved ${formatSavedAt(entry.savedAt)}`}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-900">{entry.data.exerciseName || 'Untitled exercise'}</h2>
                    <p className="mt-1 text-sm text-slate-600">
                      {entry.data.dateOfSimulation || 'No date'} · {entry.data.venue || 'No venue'} · Instructor{' '}
                      {[entry.data.instructorFirstName, entry.data.instructorLastName].filter(Boolean).join(' ') || '—'}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      {participantCount} participant{participantCount === 1 ? '' : 's'} · {avatarCount} avatar
                      {avatarCount === 1 ? '' : 's'} selected
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-3">
                    <Link
                      href={`/summary/${entry.id}`}
                      prefetch={false}
                      className="inline-flex items-center justify-center rounded-3xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
                    >
                      View
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="inline-flex items-center justify-center rounded-3xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-600 shadow-sm transition hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
