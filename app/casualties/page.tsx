'use client';

import { useState } from 'react';
import { useCasualtyProfiles } from '@/hooks/useCasualtyProfiles';
import { STAGING_SLOT_COUNT } from '@/data/casualties';

export default function CasualtiesPage() {
  const { casualties, isLoaded, resetCasualty } = useCasualtyProfiles();
  const [clearing, setClearing] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  async function handleClear(id: string) {
    setClearing(id);
    await resetCasualty(id);
    setClearing(null);
    if (expanded === id) setExpanded(null);
  }

  const slots = Array.from({ length: STAGING_SLOT_COUNT }, (_, i) => {
    const slotId = `slot-${i + 1}`;
    return casualties.find((c) => c.id === slotId) ?? null;
  });

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-8">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Casualty Staging</p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Casualty Staging</h1>
          <p className="mt-2 max-w-3xl text-slate-600">
            8 staging slots for simulation casualties. Fill a slot by clicking <strong>Clone to Staging</strong> on any
            casualty in the Authoring Library. Clear a slot to make it available again.
          </p>
        </div>

        {!isLoaded ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: STAGING_SLOT_COUNT }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-3xl bg-slate-100" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {slots.map((slot, i) => {
              const slotId = `slot-${i + 1}`;
              const isFilled = Boolean(slot && slot.name !== '');
              const isOpen = expanded === slotId;

              return (
                <div
                  key={slotId}
                  className={`flex flex-col rounded-3xl border ${
                    isFilled ? 'border-slate-200 bg-white' : 'border-dashed border-slate-300 bg-slate-50'
                  }`}
                >
                  {/* Top section — always visible */}
                  <div className="p-5">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-400">
                      Slot {i + 1}
                    </p>

                    {/* Image */}
                    <div className="mb-3 flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-slate-100">
                      {isFilled && slot!.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={slot!.imageUrl} alt={slot!.name} className="h-full w-full object-cover" />
                      ) : (
                        <svg className="h-10 w-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                        </svg>
                      )}
                    </div>

                    {isFilled ? (
                      <>
                        <h2 className="text-base font-semibold text-slate-900">{slot!.name}</h2>
                        <p className="mt-0.5 text-sm text-slate-500">
                          {[slot!.age, slot!.sex].filter(Boolean).join(' · ')}
                        </p>

                        {/* Key fields — always shown */}
                        <dl className="mt-3 space-y-1.5">
                          {slot!.magTagSerialNumber && (
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-xs text-slate-400 shrink-0">MagTag</dt>
                              <dd className="text-xs font-semibold text-slate-700 text-right">{slot!.magTagSerialNumber}</dd>
                            </div>
                          )}
                          {slot!.bodyWeightKg !== undefined && (
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-xs text-slate-400 shrink-0">Weight</dt>
                              <dd className="text-xs font-semibold text-slate-700 text-right">{slot!.bodyWeightKg} kg</dd>
                            </div>
                          )}
                          {slot!.injuries.length > 0 && (
                            <div className="flex items-baseline justify-between gap-2">
                              <dt className="text-xs text-slate-400 shrink-0">Injuries</dt>
                              <dd className="text-xs font-semibold text-slate-700 text-right">{slot!.injuries.length}</dd>
                            </div>
                          )}
                        </dl>
                      </>
                    ) : (
                      <p className="text-xs text-slate-400">
                        Empty — clone a casualty from the Authoring Library to fill this slot.
                      </p>
                    )}
                  </div>

                  {/* More detail expandable */}
                  {isFilled && (
                    <>
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : slotId)}
                        className="flex w-full items-center justify-between border-t border-slate-100 px-5 py-2.5 text-left text-xs font-semibold text-slate-500 hover:bg-slate-50"
                      >
                        <span>More detail</span>
                        <span>{isOpen ? '▲' : '▼'}</span>
                      </button>

                      {isOpen && (
                        <div className="border-t border-slate-100 px-5 pb-4 pt-3 space-y-3">
                          {slot!.injuries.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">Injuries</p>
                              <ul className="space-y-1">
                                {slot!.injuries.map((injury, idx) => (
                                  <li key={idx} className="text-xs text-slate-700">• {injury}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          {slot!.notes && (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">Notes</p>
                              <p className="text-xs text-slate-700 whitespace-pre-wrap">{slot!.notes}</p>
                            </div>
                          )}
                          {(slot!.vitalSigns.heartRate || slot!.vitalSigns.bloodPressure || slot!.vitalSigns.respiratoryRate || slot!.vitalSigns.oxygenSaturation) && (
                            <div>
                              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-1">Vitals</p>
                              <dl className="space-y-1">
                                {slot!.vitalSigns.heartRate && <div className="flex justify-between"><dt className="text-xs text-slate-400">HR</dt><dd className="text-xs text-slate-700">{slot!.vitalSigns.heartRate}</dd></div>}
                                {slot!.vitalSigns.bloodPressure && <div className="flex justify-between"><dt className="text-xs text-slate-400">BP</dt><dd className="text-xs text-slate-700">{slot!.vitalSigns.bloodPressure}</dd></div>}
                                {slot!.vitalSigns.respiratoryRate && <div className="flex justify-between"><dt className="text-xs text-slate-400">RR</dt><dd className="text-xs text-slate-700">{slot!.vitalSigns.respiratoryRate}</dd></div>}
                                {slot!.vitalSigns.oxygenSaturation && <div className="flex justify-between"><dt className="text-xs text-slate-400">SpO2</dt><dd className="text-xs text-slate-700">{slot!.vitalSigns.oxygenSaturation}</dd></div>}
                              </dl>
                            </div>
                          )}
                          <button
                            type="button"
                            disabled={clearing === slotId}
                            onClick={() => handleClear(slotId)}
                            className="w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          >
                            {clearing === slotId ? 'Clearing…' : 'Clear slot'}
                          </button>
                        </div>
                      )}
                    </>
                  )}

                  {/* Clear button when collapsed */}
                  {isFilled && !isOpen && (
                    <div className="px-5 pb-4">
                      <button
                        type="button"
                        disabled={clearing === slotId}
                        onClick={() => handleClear(slotId)}
                        className="text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                      >
                        {clearing === slotId ? 'Clearing…' : 'Clear slot'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
