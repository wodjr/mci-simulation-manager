'use client';

import { useRef, useState } from 'react';
import type { AvatarFile } from '@/types/casualty';

interface AvatarUploadProps {
  value?: AvatarFile;
  onChange: (avatar: AvatarFile | undefined) => void;
}

const ACCEPTED_EXTENSIONS = '.jpg,.jpeg,.png,.gif,.webp,.obj';

export function AvatarUpload({ value, onChange }: AvatarUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  function handleFile(file: File | undefined) {
    if (!file) return;
    setError('');

    const isImage = file.type.startsWith('image/');
    const isObj = file.name.toLowerCase().endsWith('.obj');
    if (!isImage && !isObj) {
      setError('Please choose a JPEG, PNG, GIF, WEBP, or OBJ file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      onChange({ name: file.name, type: file.type || 'model/obj', dataUrl: String(reader.result) });
    };
    reader.readAsDataURL(file);
  }

  return (
    <div>
      <span className="block text-sm font-medium text-slate-700">Casualty avatar</span>
      <div className="mt-2 flex flex-wrap items-center gap-4">
        {value ? (
          value.type.startsWith('image/') ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value.dataUrl} alt={value.name} className="h-40 w-40 rounded-3xl border border-slate-200 object-cover" />
          ) : (
            <div className="flex h-40 w-40 flex-col items-center justify-center rounded-3xl border border-slate-200 bg-slate-50 text-center text-sm text-slate-500">
              <span aria-hidden className="text-3xl">🧊</span>
              <span className="mt-2 px-2 leading-tight break-words">{value.name}</span>
            </div>
          )
        ) : (
          <div className="flex h-40 w-40 items-center justify-center rounded-3xl border border-dashed border-slate-300 text-sm text-slate-400">
            No file
          </div>
        )}

        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            onChange={(event) => handleFile(event.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
          >
            {value ? 'Replace file' : 'Upload avatar'}
          </button>
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange(undefined);
                if (inputRef.current) inputRef.current.value = '';
              }}
              className="text-left text-sm font-semibold text-rose-700 hover:underline"
            >
              Remove
            </button>
          )}
        </div>
      </div>
      <p className="mt-2 text-xs text-slate-500">JPEG, PNG, GIF, WEBP, or a 3D model (.obj). Images preview here; OBJ files are stored as-is.</p>
      {error && <p className="mt-2 text-xs font-semibold text-rose-700">{error}</p>}
    </div>
  );
}
