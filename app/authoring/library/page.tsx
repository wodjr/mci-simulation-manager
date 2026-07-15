'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Casualty } from '@/types/casualty';
import { parseExcelFile } from '@/lib/authoring/parser';
import { clearCasualtyLibrary, loadCasualtyLibrary, saveCasualtyLibrary } from '@/lib/authoring/storage';
import { CasualtyCard } from '@/components/authoring/CasualtyCard';
import { ImportWorkbook } from '@/components/authoring/ImportWorkbook';

export default function LibraryPage() {
  const [casualties, setCasualties] = useState<Casualty[]>([]);
  const [query, setQuery] = useState('');
  const [importState, setImportState] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setCasualties(loadCasualtyLibrary());
  }, []);

  const filteredCasualties = useMemo(
    () =>
      casualties.filter((casualty) => {
        const lowerQuery = query.toLowerCase();
        return (
          casualty.title.toLowerCase().includes(lowerQuery) ||
          casualty.injurySummary.toLowerCase().includes(lowerQuery) ||
          casualty.severityTags.some((tag) => tag.toLowerCase().includes(lowerQuery))
        );
      }),
    [casualties, query]
  );

  async function handleImport(file: File) {
    setImportState('loading');
    setErrorMessage('');

    try {
      const parsed = await parseExcelFile(file);
      if (parsed.length === 0) {
        throw new Error('No casualty data found in the workbook.');
      }

      const parsedTitles = new Set(parsed.map((casualty) => casualty.title));
      const remaining = casualties.filter((casualty) => !(casualty.scenarioType === 'Imported' && parsedTitles.has(casualty.title)));
      const nextLibrary = [...remaining, ...parsed];
      saveCasualtyLibrary(nextLibrary);
      setCasualties(nextLibrary);
      setImportState('success');
    } catch (error) {
      console.error(error);
      setImportState('error');
      setErrorMessage(error instanceof Error ? error.message : 'Import failed.');
    }
  }

  function handleClearLibrary() {
    const confirmed = window.confirm('Remove all saved casualties from this browser? This cannot be undone.');
    if (!confirmed) return;
    clearCasualtyLibrary();
    setCasualties([]);
    setImportState('idle');
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-slate-500">Casualty Library</p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900">Saved casualties</h1>
            <p className="mt-2 text-slate-600">Browse imported scenarios, filter by keyword, or upload a workbook.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/authoring/new-casualty" className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
              + Add New Casualty
            </Link>
            <Link href="/authoring" className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              ← Back
            </Link>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <label className="block text-sm font-medium text-slate-700">
                Search library
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by title, summary, or tag"
                  className="mt-3 w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-slate-900 focus:ring-2 focus:ring-slate-100"
                />
              </label>
            </div>

            {filteredCasualties.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold">No casualties found</h2>
                <p className="mt-2 text-slate-600">Upload a workbook or add a new casualty to start building your scenario library.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredCasualties.map((casualty) => (
                  <CasualtyCard key={casualty.id} casualty={casualty} />
                ))}
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Import workbook</h2>
              <p className="mt-2 text-slate-600">Upload an Excel workbook to parse casualty scenarios into the library.</p>
              <div className="mt-6">
                <ImportWorkbook onImport={handleImport} importState={importState} errorMessage={errorMessage} />
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold">Library stats</h2>
              <dl className="mt-4 grid gap-4">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <dt className="text-sm text-slate-500">Total scenarios</dt>
                  <dd className="mt-2 text-3xl font-semibold text-slate-900">{casualties.length}</dd>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <dt className="text-sm text-slate-500">Filtered results</dt>
                  <dd className="mt-2 text-3xl font-semibold text-slate-900">{filteredCasualties.length}</dd>
                </div>
              </dl>
              {casualties.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearLibrary}
                  className="mt-4 w-full rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Clear library
                </button>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
