'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import {
  hasMigratedToServer,
  markMigratedToServer,
  readLegacyLocalCasualtyOverrides,
  readLegacyLocalHistory
} from '@/lib/storage';
import type { SimulationHistoryEntry, CasualtyProfile } from '@/types/project';

export default function MigrationBanner() {
  const pathname = usePathname();
  const [pending, setPending] = useState<{
    history: SimulationHistoryEntry[];
    overrides: Record<string, CasualtyProfile>;
  } | null>(null);
  const [status, setStatus] = useState<'idle' | 'importing' | 'error'>('idle');

  useEffect(() => {
    if (pathname === '/login' || hasMigratedToServer()) return;

    const history = readLegacyLocalHistory();
    const overrides = readLegacyLocalCasualtyOverrides();

    if (history.length === 0 && Object.keys(overrides).length === 0) {
      markMigratedToServer();
      return;
    }

    setPending({ history, overrides });
  }, [pathname]);

  if (!pending) return null;

  const handleImport = async () => {
    setStatus('importing');
    try {
      for (const entry of pending.history) {
        await fetch('/api/simulations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: entry.id, savedAt: entry.savedAt, updatedAt: entry.updatedAt, data: entry.data })
        });
      }
      for (const profile of Object.values(pending.overrides)) {
        await fetch(`/api/casualties/${profile.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(profile)
        });
      }
      markMigratedToServer();
      setPending(null);
      window.location.reload();
    } catch {
      setStatus('error');
    }
  };

  const handleDismiss = () => {
    markMigratedToServer();
    setPending(null);
  };

  const count = pending.history.length + Object.keys(pending.overrides).length;

  return (
    <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6 lg:px-8 print:hidden">
      <div className="flex flex-col gap-3 rounded-3xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 sm:flex-row sm:items-center sm:justify-between">
        <p>
          We found {count} saved item{count === 1 ? '' : 's'} in this browser from before shared accounts. Import
          them so they&apos;re available on every device?
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={handleImport}
            disabled={status === 'importing'}
            className="rounded-3xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60"
          >
            {status === 'importing' ? 'Importing…' : 'Import'}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-3xl border border-sky-300 bg-white px-4 py-2 text-sm font-semibold text-sky-700 transition hover:bg-sky-100"
          >
            Dismiss
          </button>
        </div>
        {status === 'error' && <p className="text-red-600">Import failed. Please try again.</p>}
      </div>
    </div>
  );
}
