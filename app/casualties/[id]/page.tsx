'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import type { CasualtyProfile } from '@/types/project';
import { useCasualtyProfiles } from '@/hooks/useCasualtyProfiles';
import { readFileAsDataUrl, readImageFileAsCompressedDataUrl } from '@/lib/files';
import { loadCasualtyLibrary } from '@/lib/authoring/storage';

const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const MAX_MODEL_BYTES = 5 * 1024 * 1024;

export default function CasualtyEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { casualties, isLoaded, updateCasualty, resetCasualty } = useCasualtyProfiles();
  const [formState, setFormState] = useState<CasualtyProfile | null>(null);
  const [injuriesText, setInjuriesText] = useState('');
  const [imageError, setImageError] = useState('');
  const [modelError, setModelError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [authoringId, setAuthoringId] = useState<string | null>(null);

  useEffect(() => {
    if (formState || !isLoaded) return;
    const found = casualties.find((casualty) => casualty.id === params.id);
    if (found) {
      setFormState(found);
      setInjuriesText(found.injuries.join('\n'));
    }
  }, [casualties, formState, isLoaded, params.id]);

  // Find the matching authoring casualty by magTagSerialNumber === profile id
  useEffect(() => {
    const library = loadCasualtyLibrary();
    const match = library.find((c) => c.magTagSerialNumber === params.id);
    if (match) setAuthoringId(match.id);
  }, [params.id]);

  if (!isLoaded) {
    return null;
  }

  if (!formState) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Casualty library</p>
          <h1 className="mt-3 text-2xl font-semibold text-slate-900">Casualty not found</h1>
          <Link
            href="/casualties"
            className="mt-6 inline-flex items-center justify-center rounded-3xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
          >
            Back to library
          </Link>
        </div>
      </main>
    );
  }

  const handleFieldChange = (field: keyof CasualtyProfile, value: string) => {
    setFormState((current) => (current ? { ...current, [field]: value } : current));
  };

  const handleVitalSignChange = (field: keyof CasualtyProfile['vitalSigns'], value: string) => {
    setFormState((current) => (current ? { ...current, vitalSigns: { ...current.vitalSigns, [field]: value } } : current));
  };

  const handleImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!['image/png', 'image/jpeg'].includes(file.type)) {
      setImageError('Please upload a PNG or JPEG image.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Image is too large (max 3MB).');
      return;
    }

    setImageError('');
    const dataUrl = await readImageFileAsCompressedDataUrl(file);
    setFormState((current) => (current ? { ...current, imageUrl: dataUrl } : current));
  };

  const handleRemoveImage = () => {
    setImageError('');
    setFormState((current) => (current ? { ...current, imageUrl: '' } : current));
  };

  const handleModelChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.obj')) {
      setModelError('Please upload a .obj file.');
      return;
    }
    if (file.size > MAX_MODEL_BYTES) {
      setModelError('3D model file is too large (max 5MB).');
      return;
    }

    setModelError('');
    const dataUrl = await readFileAsDataUrl(file);
    setFormState((current) => (current ? { ...current, modelFileName: file.name, modelDataUrl: dataUrl } : current));
  };

  const handleRemoveModel = () => {
    setModelError('');
    setFormState((current) => (current ? { ...current, modelFileName: undefined, modelDataUrl: undefined } : current));
  };

  const handleSave = async () => {
    if (!formState) return;
    const injuries = injuriesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    try {
      await updateCasualty({ ...formState, injuries });
      router.push('/casualties');
    } catch {
      setSaveError('Could not save changes. The uploaded photo or 3D model may be too large.');
    }
  };

  const handleResetToDefault = async () => {
    await resetCasualty(formState.id);
    router.push('/casualties');
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="mb-8 space-y-3">
          <p className="text-sm uppercase tracking-[0.3em] text-sky-600">Casualty library</p>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Edit {formState.code}</h1>
            {authoringId && (
              <Link
                href={`/authoring/casualty/${authoringId}`}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
              >
                <span>View in Authoring Studio</span>
                <span aria-hidden>→</span>
              </Link>
            )}
          </div>
          <p className="max-w-3xl text-slate-600">
            Update this casualty&apos;s profile details, photo, and 3D model file. Changes apply to every future
            setup that uses this casualty.
          </p>
        </div>

        <div className="space-y-8">
          <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="mb-4 text-xl font-semibold text-slate-900">Profile photo</h2>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-sky-100">
                {formState.imageUrl.startsWith('data:') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={formState.imageUrl} alt={`${formState.code} profile`} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-3xl font-semibold text-sky-600">{formState.code.slice(0, 2).toUpperCase()}</span>
                )}
              </div>
              <div className="space-y-2">
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleImageChange}
                  className="block text-sm text-slate-700 file:mr-3 file:rounded-full file:border-0 file:bg-sky-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-sky-700"
                />
                <p className="text-xs text-slate-500">PNG or JPEG, up to 3MB.</p>
                {imageError && <p className="text-sm text-red-600">{imageError}</p>}
                {formState.imageUrl.startsWith('data:') && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="text-sm font-semibold text-red-600 hover:text-red-700"
                  >
                    Remove photo
                  </button>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="mb-4 text-xl font-semibold text-slate-900">3D model file</h2>
            <div className="space-y-2">
              <input
                type="file"
                accept=".obj"
                onChange={handleModelChange}
                className="block text-sm text-slate-700 file:mr-3 file:rounded-full file:border-0 file:bg-sky-600 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-sky-700"
              />
              <p className="text-xs text-slate-500">Wavefront .obj file, up to 5MB.</p>
              {modelError && <p className="text-sm text-red-600">{modelError}</p>}
              {formState.modelFileName && (
                <div className="flex items-center gap-3 text-sm text-slate-700">
                  <span>Current file: {formState.modelFileName}</span>
                  <button type="button" onClick={handleRemoveModel} className="font-semibold text-red-600 hover:text-red-700">
                    Remove
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="mb-4 text-xl font-semibold text-slate-900">Casualty details</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Code / display name</span>
                <input
                  type="text"
                  value={formState.code}
                  onChange={(event) => handleFieldChange('code', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Full name</span>
                <input
                  type="text"
                  value={formState.name}
                  onChange={(event) => handleFieldChange('name', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Age</span>
                <input
                  type="text"
                  value={formState.age}
                  onChange={(event) => handleFieldChange('age', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Sex</span>
                <input
                  type="text"
                  value={formState.sex}
                  onChange={(event) => handleFieldChange('sex', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
            </div>

            <label className="mt-4 block">
              <span className="text-sm font-medium text-slate-700">Injuries (one per line)</span>
              <textarea
                value={injuriesText}
                onChange={(event) => setInjuriesText(event.target.value)}
                rows={4}
                className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>

            <label className="mt-4 block">
              <span className="text-sm font-medium text-slate-700">Important notes</span>
              <textarea
                value={formState.notes}
                onChange={(event) => handleFieldChange('notes', event.target.value)}
                rows={3}
                className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
              />
            </label>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="mb-4 text-xl font-semibold text-slate-900">Vital signs</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-slate-700">Heart rate</span>
                <input
                  type="text"
                  value={formState.vitalSigns.heartRate}
                  onChange={(event) => handleVitalSignChange('heartRate', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Respiratory rate</span>
                <input
                  type="text"
                  value={formState.vitalSigns.respiratoryRate}
                  onChange={(event) => handleVitalSignChange('respiratoryRate', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Blood pressure</span>
                <input
                  type="text"
                  value={formState.vitalSigns.bloodPressure}
                  onChange={(event) => handleVitalSignChange('bloodPressure', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700">Oxygen saturation</span>
                <input
                  type="text"
                  value={formState.vitalSigns.oxygenSaturation}
                  onChange={(event) => handleVitalSignChange('oxygenSaturation', event.target.value)}
                  className="mt-1 block w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-slate-900 shadow-sm outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
                />
              </label>
            </div>
          </section>

          {saveError && (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{saveError}</div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center justify-center rounded-3xl bg-sky-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
            >
              Save changes
            </button>
            <Link
              href="/casualties"
              className="inline-flex items-center justify-center rounded-3xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="button"
              onClick={handleResetToDefault}
              className="inline-flex items-center justify-center rounded-3xl border border-red-200 bg-white px-6 py-3 text-sm font-semibold text-red-600 shadow-sm transition hover:bg-red-50"
            >
              Reset to default
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
