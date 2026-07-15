'use client';

import Link from 'next/link';
import { useCasualtyProfiles } from '@/hooks/useCasualtyProfiles';

export default function CasualtiesPage() {
  const { casualties } = useCasualtyProfiles();

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-8">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Casualty library</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Manage casualty profiles</h1>
          <p className="mt-2 max-w-3xl text-slate-600">
            Edit casualty details, upload a profile photo, or attach a 3D model file (.obj) used for mixed reality
            delivery. Changes are saved in this browser and apply to every setup.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {casualties.map((casualty) => (
            <div key={casualty.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <div className="mb-3 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-sky-100">
                {casualty.imageUrl.startsWith('data:') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={casualty.imageUrl} alt={`${casualty.code} profile`} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-3xl font-semibold text-sky-600">{casualty.code.slice(0, 2).toUpperCase()}</span>
                )}
              </div>
              <h2 className="text-lg font-semibold text-slate-900">{casualty.code}</h2>
              <p className="text-sm text-slate-600">
                {casualty.name} · {casualty.age} · {casualty.sex}
              </p>
              {casualty.modelFileName && (
                <p className="mt-1 truncate text-xs text-slate-500">3D model: {casualty.modelFileName}</p>
              )}
              <Link
                href={`/casualties/${casualty.id}`}
                prefetch={false}
                className="mt-4 inline-flex items-center justify-center rounded-3xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
              >
                Edit profile
              </Link>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
