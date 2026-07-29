import Link from 'next/link';
import type { Casualty } from '@/types/casualty';

interface CasualtyCardProps {
  casualty: Casualty;
}

export function CasualtyCard({ casualty }: CasualtyCardProps) {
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

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={`/authoring/casualty/${casualty.id}`} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
          View
        </Link>
        <button className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100">
          Clone
        </button>
        {casualty.magTagSerialNumber && (
          <Link
            href={`/casualties/${casualty.magTagSerialNumber}`}
            className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-semibold text-sky-700 hover:bg-sky-100"
          >
            View profile →
          </Link>
        )}
      </div>
    </article>
  );
}
