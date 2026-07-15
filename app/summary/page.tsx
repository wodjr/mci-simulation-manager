'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { SimulationHistoryEntry } from '@/types/project';
import { getActiveSummaryId, getHistoryEntry } from '@/lib/storage';
import SimulationSummaryView from '@/components/SimulationSummaryView';

export default function SummaryPage() {
  const [latestEntry, setLatestEntry] = useState<SimulationHistoryEntry | null | undefined>(undefined);

  useEffect(() => {
    const activeId = getActiveSummaryId();
    if (!activeId) {
      setLatestEntry(null);
      return;
    }
    getHistoryEntry(activeId)
      .then(setLatestEntry)
      .catch(() => setLatestEntry(null));
  }, []);

  if (latestEntry === undefined) {
    return null;
  }

  if (!latestEntry) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Summary</p>
          <h1 className="mt-3 text-2xl font-semibold text-slate-900">No completed setup yet</h1>
          <p className="mt-2 text-slate-600">Complete the simulation setup form to see a summary here.</p>
          <Link
            href="/setup"
            className="mt-6 inline-flex items-center justify-center rounded-3xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            Go to setup
          </Link>
        </div>
      </main>
    );
  }

  return <SimulationSummaryView entry={latestEntry} />;
}
