'use client';

import type { CasualtyProfile } from '@/types/project';

type Props = {
  casualty: CasualtyProfile;
  onClose: () => void;
};

export default function CasualtyDetailModal({ casualty, onClose }: Props) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-3xl overflow-hidden rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-slate-200 p-6">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.3em] text-sky-600">Casualty profile</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-900">{casualty.code}</h2>
            <p className="mt-1 text-sm text-slate-600">{casualty.age} • {casualty.sex}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
          >
            Close
          </button>
        </div>
        <div className="grid gap-6 p-6 md:grid-cols-[320px_1fr]">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-3xl bg-sky-100">
              {casualty.imageUrl.startsWith('data:') ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={casualty.imageUrl} alt={`${casualty.code} profile`} className="h-full w-full object-cover" />
              ) : (
                <span className="text-5xl font-semibold text-sky-600">{casualty.code.slice(0, 2).toUpperCase()}</span>
              )}
            </div>
            {casualty.modelFileName && (
              <p className="mt-3 truncate text-xs text-slate-500">3D model: {casualty.modelFileName}</p>
            )}
            <div className="mt-5 space-y-4 text-sm text-slate-700">
              <div>
                <p className="font-semibold text-slate-900">Vital signs</p>
                <ul className="mt-2 space-y-2">
                  <li>HR: {casualty.vitalSigns.heartRate}</li>
                  <li>RR: {casualty.vitalSigns.respiratoryRate}</li>
                  <li>BP: {casualty.vitalSigns.bloodPressure}</li>
                  <li>SpO₂: {casualty.vitalSigns.oxygenSaturation}</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <section className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-lg font-semibold text-slate-900">Injuries</h3>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                {casualty.injuries.map((injury) => (
                  <li key={injury} className="rounded-2xl bg-white p-3 shadow-sm">{injury}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-lg font-semibold text-slate-900">Important notes</h3>
              <p className="mt-4 text-sm leading-7 text-slate-700">{casualty.notes}</p>
            </section>

            <section className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-lg font-semibold text-slate-900">Key information</h3>
              <div className="mt-4 space-y-2 text-sm text-slate-700">
                <div>
                  <span className="font-semibold text-slate-900">ID:</span> {casualty.id}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Name:</span> {casualty.name}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Age:</span> {casualty.age}
                </div>
                <div>
                  <span className="font-semibold text-slate-900">Sex:</span> {casualty.sex}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
