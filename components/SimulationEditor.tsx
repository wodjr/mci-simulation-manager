'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { CasualtyProfile, HeadsetParticipant, SimulationData } from '@/types/project';
import { defaultHeadsetIds } from '@/data/headsets';
import { loadHeadsetIdList, saveHeadsetIdList } from '@/lib/storage';
import { useCasualtyProfiles } from '@/hooks/useCasualtyProfiles';
import CasualtyDetailModal from './CasualtyDetailModal';

const ADD_NEW_HEADSET_ID = '__add_new_headset_id__';

type Props = {
  data: SimulationData;
  onChange: (updater: (current: SimulationData) => SimulationData) => void;
  errors: Record<string, string>;
  onSubmit: () => void;
  submitLabel: string;
  onCancel?: () => void;
  cancelLabel?: string;
  footerNote?: string;
};

export default function SimulationEditor({
  data,
  onChange,
  errors,
  onSubmit,
  submitLabel,
  onCancel,
  cancelLabel = 'Cancel',
  footerNote
}: Props) {
  const { casualties } = useCasualtyProfiles();
  const [selectedCasualty, setSelectedCasualty] = useState<CasualtyProfile | null>(null);
  const [headsetIdList, setHeadsetIdList] = useState<string[]>(defaultHeadsetIds);
  const [addingHeadsetIdForIndex, setAddingHeadsetIdForIndex] = useState<number | null>(null);
  const [newHeadsetIdDraft, setNewHeadsetIdDraft] = useState('');
  const [isManagingHeadsetIds, setIsManagingHeadsetIds] = useState(false);
  const [newHeadsetIdError, setNewHeadsetIdError] = useState('');
  const waveTableScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollWaveTable, setCanScrollWaveTable] = useState(false);

  useEffect(() => {
    const savedHeadsetIdList = loadHeadsetIdList();
    if (savedHeadsetIdList) {
      setHeadsetIdList(savedHeadsetIdList);
    }
  }, []);

  useEffect(() => {
    const el = waveTableScrollRef.current;
    if (!el) return;

    const updateScrollState = () => {
      setCanScrollWaveTable(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
    };

    updateScrollState();
    el.addEventListener('scroll', updateScrollState);
    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener('scroll', updateScrollState);
      resizeObserver.disconnect();
    };
  }, [casualties]);

  useEffect(() => {
    saveHeadsetIdList(headsetIdList);
  }, [headsetIdList]);

  const selectedAvatarCount = useMemo(
    () => data.waves.reduce((sum, wave) => sum + wave.selectedIds.length, 0),
    [data.waves]
  );

  const handleInputChange = (field: keyof SimulationData, value: string) => {
    onChange((current) => ({ ...current, [field]: value }));
  };

  const handleParticipantChange = (index: number, field: keyof HeadsetParticipant, value: string) => {
    onChange((current) => {
      const updated = [...current.participants];
      updated[index] = { ...updated[index], [field]: value };
      return { ...current, participants: updated };
    });
  };

  const headsetIdOptions = useMemo(() => {
    const combined = new Set(headsetIdList);
    data.participants.forEach((participant) => {
      if (participant.id) combined.add(participant.id);
    });
    return Array.from(combined);
  }, [headsetIdList, data.participants]);

  const handleHeadsetIdSelect = (index: number, value: string) => {
    if (value === ADD_NEW_HEADSET_ID) {
      setNewHeadsetIdDraft('');
      setNewHeadsetIdError('');
      setAddingHeadsetIdForIndex(index);
      return;
    }
    handleParticipantChange(index, 'id', value);
  };

  const handleSaveNewHeadsetId = (index: number) => {
    const trimmed = newHeadsetIdDraft.trim();
    if (!trimmed) return;

    const isTakenElsewhere = data.participants.some((participant, i) => i !== index && participant.id === trimmed);
    if (isTakenElsewhere) {
      setNewHeadsetIdError('This headset ID is already assigned to another participant.');
      return;
    }

    setHeadsetIdList((current) => (current.includes(trimmed) ? current : [...current, trimmed]));
    handleParticipantChange(index, 'id', trimmed);
    setAddingHeadsetIdForIndex(null);
    setNewHeadsetIdDraft('');
    setNewHeadsetIdError('');
  };

  const handleCancelNewHeadsetId = () => {
    setAddingHeadsetIdForIndex(null);
    setNewHeadsetIdDraft('');
    setNewHeadsetIdError('');
  };

  const handleRemoveHeadsetId = (id: string) => {
    setHeadsetIdList((current) => current.filter((item) => item !== id));
    onChange((current) => ({
      ...current,
      participants: current.participants.map((participant) => (participant.id === id ? { ...participant, id: '' } : participant))
    }));
  };

  const handleWaveToggle = (waveIndex: number, casualtyId: string) => {
    onChange((current) => {
      const updatedWaves = current.waves.map((wave, index) => {
        if (index !== waveIndex) return wave;
        const selectedIds = wave.selectedIds.includes(casualtyId)
          ? wave.selectedIds.filter((id) => id !== casualtyId)
          : [...wave.selectedIds, casualtyId];

        return { ...wave, selectedIds };
      });
      return { ...current, waves: updatedWaves };
    });
  };

  const handleReviewCasualty = (casualty: CasualtyProfile) => {
    setSelectedCasualty(casualty);
  };

  return (
    <div className="space-y-8">
      <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Simulation information</h2>
            <p className="text-sm text-slate-600">Enter the session details and instructor information.</p>
          </div>
          <div className="rounded-full bg-white px-3 py-1 text-sm text-slate-700 shadow-sm">Selected avatars: {selectedAvatarCount}/6</div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Date of Simulation</span>
            <input
              type="date"
              value={data.dateOfSimulation}
              onChange={(event) => handleInputChange('dateOfSimulation', event.target.value)}
              className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            {errors.dateOfSimulation && <span className="text-sm text-red-600">{errors.dateOfSimulation}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Exercise Name</span>
            <input
              type="text"
              value={data.exerciseName}
              onChange={(event) => handleInputChange('exerciseName', event.target.value)}
              className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            {errors.exerciseName && <span className="text-sm text-red-600">{errors.exerciseName}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Venue</span>
            <input
              type="text"
              value={data.venue}
              onChange={(event) => handleInputChange('venue', event.target.value)}
              className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            {errors.venue && <span className="text-sm text-red-600">{errors.venue}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">App Version</span>
            <input
              type="text"
              value={data.appVersion}
              onChange={(event) => handleInputChange('appVersion', event.target.value)}
              className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            {errors.appVersion && <span className="text-sm text-red-600">{errors.appVersion}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Instructor ID</span>
            <input
              type="text"
              value={data.instructorId}
              onChange={(event) => handleInputChange('instructorId', event.target.value)}
              className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            {errors.instructorId && <span className="text-sm text-red-600">{errors.instructorId}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Instructor First Name</span>
            <input
              type="text"
              value={data.instructorFirstName}
              onChange={(event) => handleInputChange('instructorFirstName', event.target.value)}
              className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            {errors.instructorFirstName && <span className="text-sm text-red-600">{errors.instructorFirstName}</span>}
          </label>

          <label className="block">
            <span className="text-sm font-medium text-slate-700">Instructor Last Name</span>
            <input
              type="text"
              value={data.instructorLastName}
              onChange={(event) => handleInputChange('instructorLastName', event.target.value)}
              className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
            />
            {errors.instructorLastName && <span className="text-sm text-red-600">{errors.instructorLastName}</span>}
          </label>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Headset participants</h2>
            <p className="text-sm text-slate-600">Enter up to 8 participants and assign their simulation roles.</p>
          </div>
          {!isManagingHeadsetIds && (
            <button
              type="button"
              onClick={() => setIsManagingHeadsetIds(true)}
              className="shrink-0 rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Manage headset IDs
            </button>
          )}
        </div>

        {isManagingHeadsetIds && (
          <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3">
            <div className="mb-2 flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-slate-700">Headset ID list:</span>
              <button
                type="button"
                onClick={() => setIsManagingHeadsetIds(false)}
                className="shrink-0 rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {headsetIdList.map((id) => (
                <span key={id} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-sm text-slate-700">
                  {id}
                  <button
                    type="button"
                    onClick={() => handleRemoveHeadsetId(id)}
                    aria-label={`Remove ${id}`}
                    className="text-slate-500 transition hover:text-red-600"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {data.participants.map((participant, index) => (
            <div key={index} className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_1fr_1fr_220px]">
              <label className="block">
                <span className="text-sm text-slate-700">Headset ID</span>
                {addingHeadsetIdForIndex === index ? (
                  <div className="mt-1">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={newHeadsetIdDraft}
                        onChange={(event) => setNewHeadsetIdDraft(event.target.value)}
                        placeholder="New headset ID"
                        className="block w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveNewHeadsetId(index)}
                        className="shrink-0 rounded-2xl bg-sky-600 px-3 text-sm font-semibold text-white transition hover:bg-sky-700"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelNewHeadsetId}
                        className="shrink-0 rounded-2xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        Cancel
                      </button>
                    </div>
                    {newHeadsetIdError && <p className="mt-1 text-sm text-red-600">{newHeadsetIdError}</p>}
                  </div>
                ) : (
                  <select
                    value={participant.id}
                    onChange={(event) => handleHeadsetIdSelect(index, event.target.value)}
                    className="mt-1 block w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                  >
                    <option value="">Select headset ID</option>
                    {headsetIdOptions.map((id) => {
                      const isTakenElsewhere = data.participants.some(
                        (other, otherIndex) => otherIndex !== index && other.id === id
                      );
                      return (
                        <option key={id} value={id} disabled={isTakenElsewhere}>
                          {id}
                          {isTakenElsewhere ? ' (assigned)' : ''}
                        </option>
                      );
                    })}
                    <option value={ADD_NEW_HEADSET_ID}>+ Register new headset ID</option>
                  </select>
                )}
              </label>

              <label className="block">
                <span className="text-sm text-slate-700">First name</span>
                <input
                  type="text"
                  value={participant.firstName}
                  onChange={(event) => handleParticipantChange(index, 'firstName', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>

              <label className="block">
                <span className="text-sm text-slate-700">Last name</span>
                <input
                  type="text"
                  value={participant.lastName}
                  onChange={(event) => handleParticipantChange(index, 'lastName', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>

              <label className="block">
                <span className="text-sm text-slate-700">Role</span>
                <select
                  value={participant.role}
                  onChange={(event) => handleParticipantChange(index, 'role', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                >
                  <option value="">Select role</option>
                  <option value="Assessor">Assessor</option>
                  <option value="Pri. Doctor">Pri. Doctor</option>
                  <option value="Doctor">Doctor</option>
                  <option value="Nurse">Nurse</option>
                  <option value="Backup Doc">Backup Doc</option>
                </select>
              </label>
            </div>
          ))}
        </div>

        {errors.participants && <p className="mt-3 text-sm text-red-600">{errors.participants}</p>}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">Wave & casualty selection</h2>
            <p className="text-sm text-slate-600">Review each casualty’s profile before assigning them to a wave.</p>
          </div>
          {canScrollWaveTable && (
            <p className="shrink-0 text-xs font-semibold text-sky-600">Swipe to see more →</p>
          )}
        </div>

        <div className="relative">
          <div
            ref={waveTableScrollRef}
            className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-4 shadow-sm"
          >
          <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="border-b border-slate-200 px-4 py-3">Wave</th>
                {casualties.map((casualty) => (
                  <th key={casualty.id} className="border-b border-slate-200 px-4 py-3 text-center">
                    <div className="mb-2 font-semibold">{casualty.code}</div>
                    <button
                      type="button"
                      onClick={() => handleReviewCasualty(casualty)}
                      className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      View profile
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.waves.map((wave, waveIndex) => (
                <tr key={wave.wave} className="border-t border-slate-200">
                  <td className="whitespace-nowrap border-slate-200 px-4 py-4 font-medium text-slate-800">{wave.wave}</td>
                  {casualties.map((casualty) => {
                    const isChecked = wave.selectedIds.includes(casualty.id);
                    const takenInWave = data.waves.find(
                      (otherWave, otherIndex) => otherIndex !== waveIndex && otherWave.selectedIds.includes(casualty.id)
                    );
                    const isDisabled = !isChecked && (Boolean(takenInWave) || selectedAvatarCount >= 6);

                    return (
                      <td key={casualty.id} className="border-slate-200 px-4 py-4 text-center">
                        <label
                          className="inline-flex cursor-pointer items-center gap-2 rounded-3xl bg-slate-50 px-3 py-2 text-sm transition hover:bg-slate-100"
                          title={takenInWave ? `Already assigned to ${takenInWave.wave}` : undefined}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleWaveToggle(waveIndex, casualty.id)}
                            disabled={isDisabled}
                            className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                          />
                          <span>{isChecked ? 'Selected' : ''}</span>
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          {canScrollWaveTable && (
            <div className="pointer-events-none absolute inset-y-0 right-0 w-10 rounded-r-3xl bg-gradient-to-l from-white to-transparent" />
          )}
        </div>

        {errors.waves && <p className="mt-3 text-sm text-red-600">{errors.waves}</p>}
      </section>

      {Object.keys(errors).length > 0 && (
        <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Please fix the highlighted fields above before continuing.
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onSubmit}
            className="inline-flex items-center justify-center rounded-3xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            {submitLabel}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex items-center justify-center rounded-3xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              {cancelLabel}
            </button>
          )}
        </div>
        {footerNote && <p className="text-sm text-slate-500">{footerNote}</p>}
      </div>

      {selectedCasualty && (
        <CasualtyDetailModal casualty={selectedCasualty} onClose={() => setSelectedCasualty(null)} />
      )}
    </div>
  );
}
