'use client';

import { useState } from 'react';

interface ImportWorkbookProps {
  onImport: (file: File) => Promise<void>;
  importState: 'idle' | 'loading' | 'success' | 'error';
  errorMessage?: string;
}

const SAMPLE_FILE_URL = '/sample-data/P_MCI_Process_Chart.xlsx';
const SAMPLE_FILE_NAME = 'P_MCI_Process_Chart.xlsx';

export function ImportWorkbook({ onImport, importState, errorMessage }: ImportWorkbookProps) {
  const [isFetchingSample, setIsFetchingSample] = useState(false);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    await onImport(file);
  }

  async function handleSampleImport() {
    setIsFetchingSample(true);
    try {
      const response = await fetch(SAMPLE_FILE_URL);
      const blob = await response.blob();
      const file = new File([blob], SAMPLE_FILE_NAME, {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      });
      await onImport(file);
    } finally {
      setIsFetchingSample(false);
    }
  }

  const isBusy = importState === 'loading' || isFetchingSample;

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-slate-700">
        Upload Excel file
        <input
          type="file"
          accept=".xls,.xlsx"
          onChange={handleFile}
          disabled={isBusy}
          className="mt-3 block w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 disabled:opacity-60"
        />
      </label>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">or</span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div>
        <button
          type="button"
          onClick={handleSampleImport}
          disabled={isBusy}
          className="w-full rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isFetchingSample ? 'Loading sample workbook…' : 'Try the sample workbook'}
        </button>
        <p className="mt-2 text-xs text-slate-500">Loads the built-in 8-casualty paediatric MCI scenario — no file needed.</p>
      </div>

      {importState === 'loading' && <p className="text-sm text-slate-600">Parsing workbook…</p>}
      {importState === 'success' && <p className="text-sm text-emerald-700">Workbook imported successfully.</p>}
      {importState === 'error' && errorMessage && <p className="text-sm text-rose-700">{errorMessage}</p>}
    </div>
  );
}
