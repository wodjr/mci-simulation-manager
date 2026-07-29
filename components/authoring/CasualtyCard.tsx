'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Casualty } from '@/types/casualty';
import { STAGING_SLOT_COUNT } from '@/data/casualties';

interface CasualtyCardProps {
  casualty: Casualty;
}

export function CasualtyCard({ casualty }: CasualtyCardProps) {
  const [cloneState, setCloneState] = useState<'idle' | 'loading' | 'done' | 'full' | 'error'>('idle');

  async function handleClone() {
    setCloneState('loading');
    try {
      // Fetch current staging slots to find the next empty one
      const response = await fetch('/api/casualties');
      if (!response.ok) throw new Error('Failed to fetch staging slots.');
      const profiles = await response.json() as { id: string; name: string }[];

      const nextEmpty = Array.from({ length: STAGING_SLOT_COUNT }, (_, i) => `slot-${i + 1}`)
        .find((slotId) => {
          const slot = profiles.find((p) => p.id === slotId);
          return !slot || slot.name === '';
        });

      if (!nextEmpty) {
        setCloneState('full');
        return;
      }

      // Build a CasualtyProfile from the authoring Casualty.
      // Keep imageUrl under 3 MB (API limit) — drop it if oversized rather than failing the clone.
      const rawImageUrl = casualty.avatar?.type.startsWith('image/') ? casualty.avatar.dataUrl : '';
      const imageUrlBytes = rawImageUrl
        ? Math.floor((rawImageUrl.length - rawImageUrl.indexOf(',') - 1) * 0.75)
        : 0;
      const imageUrl = imageUrlBytes < 3 * 1024 * 1024 ? rawImageUrl : '';

      const profile = {
        id: nextEmpty,
        code: casualty.title,
        name: casualty.patientName ?? casualty.title,
        age: casualty.patientAge !== undefined ? `${casualty.patientAge} yrs` : '',
        sex: casualty.patientSex ?? '',
        imageUrl,
        injuries: casualty.injurySummary
          ? casualty.injurySummary.split(/;|\n/).map((s) => s.trim()).filter(Boolean)
          : [],
        vitalSigns: { heartRate: '', respiratoryRate: '', bloodPressure: '', oxygenSaturation: '' },
        notes: casualty.weightAdjustedDosageNotes ?? '',
        magTagSerialNumber: casualty.magTagSerialNumber || undefined,
        bodyWeightKg: casualty.bodyWeightKg,
      };

      const putRes = await fetch(`/api/casualties/${nextEmpty}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profile),
      });
      if (!putRes.ok) throw new Error('Failed to clone to staging slot.');

      setCloneState('done');
      setTimeout(() => setCloneState('idle'), 3000);
    } catch {
      setCloneState('error');
      setTimeout(() => setCloneState('idle'), 3000);
    }
  }

  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          {casualty.avatar &&
            (casualty.avatar.type.startsWith('image/') ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={casualty.avatar.dataUrl}
                alt={casualty.patientName ?? casualty.title}
                className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-lg">
                🧊
              </div>
            ))}
          <div>
            <p className="text-sm text-slate-500">Casualty {casualty.id}</p>
            <h2 className="mt-2 text-xl font-semibold text-slate-900">{casualty.title}</h2>
            <p className="mt-2 text-slate-600">{casualty.injurySummary}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {casualty.severityTags.map((tag) => (
            <span key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-slate-700">
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link href={`/authoring/casualty/${casualty.id}`} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
          View
        </Link>
        <button
          type="button"
          disabled={cloneState === 'loading'}
          onClick={handleClone}
          className={`rounded-lg border px-4 py-2 text-sm font-semibold transition ${
            cloneState === 'done'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : cloneState === 'full'
              ? 'border-amber-200 bg-amber-50 text-amber-700'
              : cloneState === 'error'
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-slate-200 bg-slate-50 text-slate-900 hover:bg-slate-100'
          } disabled:opacity-50`}
        >
          {cloneState === 'loading' ? 'Cloning…'
            : cloneState === 'done' ? '✓ Cloned to staging'
            : cloneState === 'full' ? 'All slots full'
            : cloneState === 'error' ? 'Error — retry'
            : 'Clone to Staging'}
        </button>
      </div>
    </article>
  );
}
