'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import type { SimulationHistoryEntry } from '@/types/project';
import { getHistoryEntry } from '@/lib/storage';
import SimulationSummaryView from '@/components/SimulationSummaryView';

export default function SummaryEntryPage() {
  const params = useParams<{ id: string }>();
  const [entry, setEntry] = useState<SimulationHistoryEntry | null | undefined>(undefined);

  useEffect(() => {
    getHistoryEntry(params.id)
      .then(setEntry)
      .catch(() => setEntry(null));
  }, [params.id]);

  if (entry === undefined) {
    return null;
  }

  if (!entry) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Summary</p>
          <h1 className="mt-3 text-2xl font-semibold text-slate-900">Setup not found</h1>
          <p className="mt-2 text-slate-600">This saved setup may have been deleted from this browser.</p>
          <Link
            href="/history"
            className="mt-6 inline-flex items-center justify-center rounded-3xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            View history
          </Link>
        </div>
      </main>
    );
  }

  return <SimulationSummaryView entry={entry} />;
}
